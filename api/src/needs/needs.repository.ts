import { Inject, Injectable } from "@nestjs/common";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DB } from "../db/db.module.js";
import * as schema from "../db/schema/index.js";
import { card_links, need_cards, needs, users } from "../db/schema/index.js";
import { asc, desc, eq, max, and, isNull, or, gt} from "drizzle-orm";
import type { UpdateNeedSchemaType } from "@pass-dys/shared";

@Injectable()
export class NeedsRepository{
    constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>){}

    /**
     * Returns the need card of a user, or undefined.
     * @param userId - the user's uuid, read from the JWT
     * @returns the card's last update date, or undefined if the user has no card
     */
    async findCardByUserId(userId: string){
        const [card] = await this.db.select({ updated_at: need_cards.updated_at }).from(need_cards).where(eq(need_cards.user_id, userId)).limit(1);
        return card
    }

    /**
     * Returns all the needs of a user's card, visible or hidden, in card order.
     * @param userId - the user's uuid, read from the JWT
     * @returns the needs sorted by position, empty if the card has none
     */
    async findNeedsByUserId(userId: string){
        return await this.db.select({ id: needs.id, text: needs.text, visible: needs.visible, position: needs.position }).from(needs).where(eq(needs.user_id, userId)).orderBy(asc(needs.position))
    }

    /**
     * Returns the highest position on a user's card.
     * @param userId - the user's uuid, read from the JWT
     * @returns the highest position, or null if the card has no needs
     */
    async findLastPosition(userId: string){
        const [rows] = await this.db.select({ last: max(needs.position) }).from(needs).where(eq(needs.user_id, userId))
        return rows.last 
    }

    /**
     * Returns the card a shared link opens, only if the link is active and has not expired.
     * @param tokenHash - the hash of the link's token, computed by the service
     * @returns the owner's id and first name and the card's last update date, or undefined if the link no longer works
     */
    async findSharedCard(tokenHash: string){
        const [card] = await this.db.select({user_id: card_links.user_id, first_name: users.first_name, updated_at: need_cards.updated_at}).from(card_links).innerJoin(need_cards, eq(need_cards.user_id, card_links.user_id)).innerJoin(users, eq(users.id, card_links.user_id)).where(and(eq(card_links.token_hash, tokenHash), eq(card_links.active, true), or(isNull(card_links.expires_at), gt(card_links.expires_at, new Date()))))
        return card
    }

    /**
     * Returns the visible needs of a user's card, in card order.
     * @param userId - the uuid of the card's owner
     * @returns the needs' texts, empty if none is visible
     */
    async findVisibleNeeds(userId: string){
        return await this.db.select({ text: needs.text }).from(needs).where(and(eq(needs.user_id, userId), eq(needs.visible, true))).orderBy(asc(needs.position))
    }

    /**
     * Returns the links of a user that still work, the most recent first.
     * @param userId - the user's uuid, read from the JWT
     * @returns the links without their token hash, empty if none is active
     */
    async findActiveCardLinks(userId: string){
        return await this.db.select({id: card_links.id, name: card_links.name, expires_at: card_links.expires_at, created_at: card_links.created_at}).from(card_links).where(and(eq(card_links.user_id, userId), eq(card_links.active, true), or(isNull(card_links.expires_at), gt(card_links.expires_at, new Date())))).orderBy(desc(card_links.created_at))
    }

    /**
     * Inserts a visible need on a user's card, at the given position.
     * @param userId - the user's uuid, read from the JWT
     * @param text - the need text, already validated by CreateNeedSchema
     * @param position - the need's place on the card
     * @returns the created need
     */
    async createNeed(userId: string, text: string, position:number){
        const [need] = await this.db.insert(needs).values({ user_id: userId, text, position }).returning({id: needs.id, text: needs.text, visible: needs.visible, position: needs.position })
        return need
    }

    /**
     * Inserts a link that shares a user's card; only the hash of its token is stored.
     * @param userId - the user's uuid, read from the JWT
     * @param name - the link's name, already validated by CreateCardLinkSchema
     * @param tokenHash - the hash of the link's token, computed by the service
     * @param expiresAt - when the link stops working, or null if it never expires
     * @returns the created link, without its token hash
     */
    async createCardLink(userId: string, name: string, tokenHash : string, expiresAt: Date | null){
        const [link] = await this.db.insert(card_links).values({user_id: userId, name: name, token_hash: tokenHash, expires_at: expiresAt }).returning({id: card_links.id, name: card_links.name, expires_at: card_links.expires_at, created_at: card_links.created_at })
        return link
    }


    /**
     * Updates a need only if it belongs to the user.
     * @param userId - the user's uuid, read from the JWT
     * @param needId - the need's uuid, read from the URL
     * @param data - the fields to change: text, visible or both
     * @returns the updated need, or undefined if it does not exist or belongs to someone else
     */
    async updateNeed(userId: string, needId: string, data: UpdateNeedSchemaType){
        const [need] = await this.db.update(needs).set(data).where(and(eq(needs.id, needId), eq(needs.user_id, userId))).returning({id: needs.id, text: needs.text, visible: needs.visible, position: needs.position })
        return need
    }

    /**
     * Deletes a need only if it belongs to the user.
     * @param userId - the user's uuid, read from the JWT
     * @param needId - the need's uuid, read from the URL
     * @returns the deleted need's id, or undefined if it does not exist or belongs to someone else
     */
    async deleteNeed(userId: string, needId:string){
        const [need] = await this.db.delete(needs).where(and(eq(needs.id, needId), eq(needs.user_id, userId))).returning({id: needs.id})
        return need
    }

    /**
     * Sets the card's last update date to now, so the card shows when its needs last changed.
     * @param userId - the user's uuid, read from the JWT
     */
    async touchCard(userId: string){
        await this.db.update(need_cards).set({updated_at: new Date()}).where(eq(need_cards.user_id, userId))
    }

    /**
     * Stops a shared link only if it belongs to the user; the row is kept, but the link no longer opens the card.
     * @param userId - the user's uuid, read from the JWT
     * @param linkId - the link's uuid, read from the URL
     * @returns the stopped link's id, or undefined if it does not exist or belongs to someone else
     */
    async stopCardLink(userId: string, linkId: string){
        const [link] = await this.db.update(card_links).set({active: false}).where(and(eq(card_links.user_id, userId), eq(card_links.id, linkId))).returning({id: card_links.id})
        return link 

    }

    

}
