import { Inject, Injectable } from "@nestjs/common";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DB } from "../db/db.module.js";
import * as schema from "../db/schema/index.js";
import { need_cards, needs } from "../db/schema/index.js";
import { asc, eq, max, and} from "drizzle-orm";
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

    

}
