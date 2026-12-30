import type { CreateInvitationSchemaType, ShareProcedureSchemaType, UpdateInvitationSchemaType } from "@pass-dys/shared";
import { SharingRepository } from "./sharing.repository.js";
import { ProceduresService } from "../procedures/procedures.service.js";
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";


@Injectable()
export class SharingService{
    constructor(private readonly sharingRepository:SharingRepository, private readonly proceduresService:ProceduresService){}

    /**
     * Returns the invitation a link opens, for someone who may have no account; the invited email is masked.
     * @param token - the invitation's token, already validated by InvitationTokenSchema
     * @returns the owner's first name, the masked email, the general permission, what is shared and how many procedures are shared one by one, never their names
     */
    async findInvitation(token: string){
        const tokenHash = createHash('sha-256').update(token).digest('hex')
        const invitation = await this.sharingRepository.findPendingInvitation(tokenHash)

        if (!invitation){
            throw new NotFoundException("Cette invitation n'est plus valable.")        
        }

        const masked_email = invitation.email[0] + "•••" + invitation.email.slice(invitation.email.indexOf("@"))

        const {id, ...invitationDetails} = invitation
        const procedures_count = await this.sharingRepository.countProceduresByInvitation(id)

        return {...invitationDetails, email: masked_email, procedures_count}
    }

    /**
     * Returns the people the logged-in person invited to their space, whether they accepted or not.
     * @param userId - the id read from the JWT by the guard
     * @returns the invitations, the most recent first, empty if there are none
     */
    async findMyInvitations(userId: string){
        return await this.sharingRepository.findInvitationsByOwner(userId)
    }

    /**
     * Invites someone to the logged-in person's space; an invitation not accepted yet is renewed, and its previous link stops working.
     * @param userId - the id read from the JWT by the guard
     * @param data - the invited email, the permission and what is shared, already validated by CreateInvitationSchema
     * @returns the invitation with its token, returned only once since only its hash is stored
     */
    async createMyInvitation(userId: string, data: CreateInvitationSchemaType){
        const owner = await this.sharingRepository.findUserEmail(userId)
        if (owner?.email === data.email){
            throw new ConflictException("Tu ne peux pas t'inviter toi-même.")
        }
        
        const existingInvitation = await this.sharingRepository.findInvitationByEmail(userId, data.email)
        if (existingInvitation?.accepted_at){
            throw new ConflictException("Cette personne a déjà accès à ton espace.")
        }

        const token = randomBytes(32).toString('base64url')
        const tokenHash = createHash('sha-256').update(token).digest('hex')
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
        
        const invitation = existingInvitation 
            ? await this.sharingRepository.renewInvitation(existingInvitation.id, data, tokenHash, expiresAt)
            : await this.sharingRepository.createInvitation(userId, data, tokenHash, expiresAt)

        
        return {...invitation, token}

    }

    /**
     * Changes the permission or what is shared in one of the user's invitations; the fields left out keep their value.
     * @param userId - the id read from the JWT by the guard
     * @param invitationId - the invitation to change, already validated by InvitationIdSchema
     * @param data - the fields to change, already validated by UpdateInvitationSchema
     * @returns the updated invitation
     */
    async updateMyInvitation(userId: string, invitationId: string, data: UpdateInvitationSchemaType){
        const updatedInvitation = await this.sharingRepository.updateInvitation(userId, invitationId, data)
        if (!updatedInvitation){
            throw new NotFoundException("Cette invitation est introuvable.")        
        }
        return updatedInvitation
    }

    /**
     * Removes one of the user's invitations, accepted or not; the invited person loses access.
     * @param userId - the id read from the JWT by the guard
     * @param invitationId - the invitation to remove, already validated by InvitationIdSchema
     */
    async removeMyInvitation(userId: string, invitationId: string){
        const deletedInvitation = await this.sharingRepository.deleteInvitation(userId, invitationId)
        if (!deletedInvitation){
            throw new NotFoundException("Cette invitation est introuvable.")        
        }
    }


    /**
     * Gives the logged-in person access to the space they are invited to; refused if their account has another email than the invited one.
     * @param userId - the id read from the JWT by the guard
     * @param token - the invitation's token, already validated by InvitationTokenSchema
     */
    async acceptInvitation(userId: string, token: string){
        const tokenHash = createHash('sha-256').update(token).digest('hex')
        const pendingInvitation = await this.sharingRepository.findPendingInvitation(tokenHash)

        if (!pendingInvitation){
            throw new NotFoundException("Cette invitation n'est plus valable.")
        }

        const user = await this.sharingRepository.findUserEmail(userId)
        if (user?.email !== pendingInvitation.email){
            throw new ForbiddenException("Cette invitation est pour une autre adresse.")
        }

        const acceptedInvitation = await this.sharingRepository.acceptInvitation(tokenHash, userId)
        if (!acceptedInvitation){
            throw new NotFoundException("Cette invitation n'est plus valable.")
        }

    }

    /**
     * Shares a single procedure of the logged-in person with an email; someone who has not accepted yet gets a new link, and their general rights stay the same.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure to share, already validated by ProcedureIdSchema
     * @param data - the invited email and the permission on this procedure, already validated by ShareProcedureSchema
     * @returns the shared procedure's id and permission, with the invitation's token if the person still has to accept
     */
    async shareMyProcedure(userId: string, procedureId: string, data: ShareProcedureSchemaType){
        await this.proceduresService.findMyProcedure(userId, procedureId)

        const existingInvitation = await this.sharingRepository.findInvitationByEmail(userId, data.email)
        if (existingInvitation?.accepted_at){
            return await this.sharingRepository.saveProcedureShare(procedureId, existingInvitation.id, data)
        }

        const invitation = await this.createMyInvitation(userId, {
            email: data.email,
            permission: existingInvitation?.permission ?? 'view',
            share_procedures: existingInvitation?.share_procedures ?? false,
            share_appointments: existingInvitation?.share_appointments ?? false,
            share_documents: existingInvitation?.share_documents ?? false,
        })
        const procedureShare = await this.sharingRepository.saveProcedureShare(procedureId, invitation.id, data)
        return {...procedureShare, token: invitation.token}
    }

    /**
     * Returns the people who can access a procedure of the logged-in person, whether they accepted or not.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure, already validated by ProcedureIdSchema
     * @returns the invitations with the permission on this procedure, the most recent first, empty if nobody has access
     */
    async findMyProcedureShares(userId: string, procedureId: string){
        await this.proceduresService.findMyProcedure(userId, procedureId)
        return await this.sharingRepository.findProcedureShares(userId, procedureId)
    }

    /**
     * Stops sharing a single procedure of the logged-in person with someone; that person keeps the rest of their access.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure, already validated by ProcedureIdSchema
     * @param invitationId - the person's invitation, already validated by InvitationIdSchema
     */
    async removeMyProcedureShare(userId: string, procedureId: string, invitationId: string){
        await this.proceduresService.findMyProcedure(userId, procedureId)
        const deletedShare = await this.sharingRepository.deleteProcedureShare(procedureId, invitationId)
        if (!deletedShare){
            throw new NotFoundException("Cette démarche n'est pas partagée directement avec cette personne.")
        }
    }
 

    
}