import { Inject, Injectable } from "@nestjs/common";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DB } from "../db/db.module.js";
import * as schema from "../db/schema/index.js";
import { procedure_members, space_shares, users } from "../db/schema/index.js";
import { and, count, desc, eq, gt, isNotNull, isNull, or } from "drizzle-orm";
import type { CreateInvitationSchemaType, ShareProcedureSchemaType, UpdateInvitationSchemaType } from "@pass-dys/shared";

const invitationColumns = {
    id: space_shares.id,
    invitee_email: space_shares.invitee_email,
    permission: space_shares.permission,
    share_procedures: space_shares.share_procedures,
    share_appointments: space_shares.share_appointments,
    share_documents: space_shares.share_documents,
    expires_at: space_shares.expires_at,
    accepted_at: space_shares.accepted_at,
}

@Injectable()
export class SharingRepository{
    constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>){}

    /**
     * Returns the invitation a user already sent to an email, accepted or not.
     * @param ownerId - the owner's uuid, read from the JWT
     * @param email - the invited email, already validated by CreateInvitationSchema
     * @returns the invitation without its token hash, or undefined if this email was never invited
     */
    async findInvitationByEmail(ownerId: string, email: string){
        const [invitation] = await this.db.select(invitationColumns).from(space_shares).where(and(eq(space_shares.owner_id, ownerId), eq(space_shares.invitee_email, email))).limit(1)
        return invitation
    }

    /**
     * Returns the invitation a link opens, only if it is not accepted yet and has not expired.
     * @param tokenHash - the hash of the invitation's token, computed by the service
     * @returns the invitation's id, the owner's first name, the invited email, the permission and what is shared, or undefined if the link no longer works
     */
    async findPendingInvitation(tokenHash: string){
        const [invitation] = await this.db.select({ id: space_shares.id, owner_name : users.first_name, email: space_shares.invitee_email, permission : space_shares.permission, share_procedures: space_shares.share_procedures, share_appointments: space_shares.share_appointments, share_documents: space_shares.share_documents, }).from(space_shares).innerJoin(users, eq(space_shares.owner_id, users.id)).where(and(eq(space_shares.token_hash, tokenHash), isNull(space_shares.accepted_at), gt(space_shares.expires_at, new Date())))
        return invitation 
    }

    /**
     * Counts the procedures shared one by one through an invitation.
     * @param invitationId - the invitation's uuid, already checked by the service
     * @returns the number of procedures, 0 if there are none
     */
    async countProceduresByInvitation(invitationId: string){
        const [procedureCount] = await this.db.select({total: count()}).from(procedure_members).where(eq(procedure_members.share_id, invitationId))
        return procedureCount.total
    }

    /**
     * Returns all the invitations a user sent, accepted or not, the most recent first.
     * @param ownerId - the owner's uuid, read from the JWT
     * @returns the invitations without their token hash, each with the invited person's first name, or null if not accepted yet
     */
    async findInvitationsByOwner(ownerId: string){
        return await this.db.select({...invitationColumns, invitee_name: users.first_name}).from(space_shares).leftJoin(users, eq(space_shares.invitee_id, users.id)).where(eq(space_shares.owner_id, ownerId)).orderBy(desc(space_shares.created_at))
    }

    /**
     * Returns the email of a user's account.
     * @param userId - the user's uuid, read from the JWT
     * @returns the user's email, or undefined if the account no longer exists
     */
    async findUserEmail(userId: string){
        const [user] = await this.db.select({ email : users.email }).from(users).where((eq(users.id, userId)))
        return user 
    }

    /**
     * Inserts an invitation to a user's space; only the hash of its token is stored.
     * @param ownerId - the owner's uuid, read from the JWT
     * @param data - the invited email, the permission and what is shared, already validated by CreateInvitationSchema
     * @param tokenHash - the hash of the invitation's token, computed by the service
     * @param expiresAt - when the invitation can no longer be accepted
     * @returns the created invitation, without its token hash
     */
    async createInvitation(ownerId: string, data: CreateInvitationSchemaType, tokenHash: string, expiresAt: Date){
        const [invitation] = await this.db.insert(space_shares).values({owner_id: ownerId, invitee_email: data.email, permission: data.permission, share_procedures: data.share_procedures, share_appointments: data.share_appointments, share_documents: data.share_documents, token_hash: tokenHash, expires_at: expiresAt}).returning(invitationColumns)
        return invitation
    }

    /**
     * Changes the rights of an invitation, accepted or not, only if it belongs to the user.
     * @param ownerId - the owner's uuid, read from the JWT
     * @param invitationId - the invitation's uuid, read from the URL
     * @param data - the fields to change, already validated by UpdateInvitationSchema
     * @returns the updated invitation, or undefined if it does not exist or belongs to someone else
     */
    async updateInvitation(ownerId: string, invitationId: string, data: UpdateInvitationSchemaType){
        const [updatedInvitation] = await this.db.update(space_shares).set(data).where(and(eq(space_shares.id, invitationId), eq(space_shares.owner_id, ownerId))).returning(invitationColumns)
        return updatedInvitation
    }

    /**
     * Deletes an invitation, accepted or not, only if it belongs to the user; what it shared is no longer accessible.
     * @param ownerId - the owner's uuid, read from the JWT
     * @param invitationId - the invitation's uuid, read from the URL
     * @returns the deleted invitation's id, or undefined if it does not exist or belongs to someone else
     */
    async deleteInvitation(ownerId : string, invitationId:string){
        const [deletedInvitation] = await this.db.delete(space_shares).where(and(eq(space_shares.id, invitationId), eq(space_shares.owner_id, ownerId))).returning({id: space_shares.id})
        return deletedInvitation
    }

    /**
     * Replaces the rights, the token and the expiry of an invitation not accepted yet; its previous link stops working.
     * @param invitationId - the invitation's uuid, already checked by the service
     * @param data - the permission and what is shared, already validated by CreateInvitationSchema
     * @param tokenHash - the hash of the new token, computed by the service
     * @param expiresAt - when the invitation can no longer be accepted
     * @returns the updated invitation, or undefined if it does not exist or is already accepted
     */
    async renewInvitation(invitationId: string, data: CreateInvitationSchemaType, tokenHash: string, expiresAt: Date){
        const [invitation] = await this.db.update(space_shares).set({permission: data.permission, share_procedures: data.share_procedures, share_appointments: data.share_appointments, share_documents: data.share_documents, token_hash: tokenHash, expires_at: expiresAt}).where(and(eq(space_shares.id, invitationId), isNull(space_shares.accepted_at))).returning(invitationColumns)
        return invitation
    }


    /**
     * Links an invitation to the account that accepts it, only if it is not accepted yet and has not expired; its link stops working.
     * @param tokenHash - the hash of the invitation's token, computed by the service
     * @param userId - the uuid of the person who accepts, read from the JWT
     * @returns the accepted invitation's id, or undefined if the link no longer works
     */
    async acceptInvitation(tokenHash : string, userId: string){
        const [acceptedInvitation] = await this.db.update(space_shares).set({invitee_id: userId, accepted_at: new Date()}).where(and(eq(space_shares.token_hash, tokenHash), isNull(space_shares.accepted_at), gt(space_shares.expires_at, new Date()))).returning({id: space_shares.id})
        return acceptedInvitation 
    }

    /**
     * Shares a procedure through an invitation; if it is already shared through it, only the permission is replaced.
     * @param procedureId - the procedure's uuid, already checked by the service
     * @param invitationId - the invitation's uuid, already checked by the service
     * @param data - the permission on this procedure, already validated by ShareProcedureSchema
     * @returns the procedure's id and the saved permission
     */
    async saveProcedureShare(procedureId: string, invitationId: string, data: ShareProcedureSchemaType){
        const [procedureShare] = await this.db.insert(procedure_members).values({procedure_id: procedureId, share_id: invitationId, permission: data.permission}).onConflictDoUpdate({ target: [procedure_members.procedure_id, procedure_members.share_id], set: {permission: data.permission} }).returning({ procedure_id : procedure_members.procedure_id, permission : procedure_members.permission })
        return procedureShare
    }

    /**
     * Returns the people who can access a procedure, because it is shared with them or because all the procedures are, accepted or not.
     * @param ownerId - the owner's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, already checked by the service
     * @returns the invitations, the most recent first, each with the person's first name (null if not accepted yet) and the permission on this procedure (null if they only have the general one)
     */
    async findProcedureShares(ownerId: string, procedureId: string){
        return await this.db.select({...invitationColumns, invitee_name: users.first_name, procedure_permission: procedure_members.permission})
            .from(space_shares)
            .leftJoin(users, eq(space_shares.invitee_id, users.id))
            .leftJoin(procedure_members, and(eq(procedure_members.share_id, space_shares.id), eq(procedure_members.procedure_id, procedureId)))
            .where(and(eq(space_shares.owner_id, ownerId), or(eq(space_shares.share_procedures, true), isNotNull(procedure_members.permission))))
            .orderBy(desc(space_shares.created_at))
    }

    /**
     * Stops sharing a procedure through an invitation; the invitation itself stays.
     * @param procedureId - the procedure's uuid, already checked by the service
     * @param invitationId - the invitation's uuid, read from the URL
     * @returns the procedure's id, or undefined if it was not shared through this invitation
     */
    async deleteProcedureShare(procedureId: string, invitationId: string){
        const [deletedShare] = await this.db.delete(procedure_members).where(and(eq(procedure_members.procedure_id, procedureId), eq(procedure_members.share_id, invitationId))).returning({procedure_id: procedure_members.procedure_id})
        return deletedShare
    }


}
