import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { NeedsRepository } from "./needs.repository.js";
import type { CreateCardLinkSchemaType, CreateNeedSchemaType, UpdateNeedSchemaType } from "@pass-dys/shared";
import { createHash, randomBytes } from "node:crypto";

/**
 * Number of days a shared link works for each duration; null means it never expires.
 */
const CARD_LINK_DAYS = {
            '24h': 1,
            '7d': 7,
            '30d': 30,
            'unlimited': null,
        }

@Injectable()
export class NeedsService{
    constructor(private readonly needsRepository:NeedsRepository){}

    /**
     * Returns the need card of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @returns the card's last update date and all its needs, in card order
     */
    async findMyCard(userId:string){
        const card = await this.needsRepository.findCardByUserId(userId)
        if (!card){
            throw new NotFoundException("Carte introuvable.")
        }
        const needs = await this.needsRepository.findNeedsByUserId(userId)
        return {updated_at: card.updated_at, needs}
    }

    /**
     * Refuses a need text that is already on the logged-in person's card, whatever its upper or lower case.
     * @param userId - the id read from the JWT by the guard
     * @param text - the need text to look for
     * @param needId - the need being updated, left out of the search
     */
    async checkDuplicate(userId: string, text: string, needId?: string){
        const needs = await this.needsRepository.findNeedsByUserId(userId)
        const duplicate = needs.find((need) => need.text.toLowerCase() === text.toLowerCase() && need.id !== needId)
        if (duplicate){
            throw new ConflictException("Ce besoin est déjà sur ta carte.")
        }
    }

    /**
     * Writes a new visible need at the end of the logged-in person's card, then updates the card's date.
     * @param userId - the id read from the JWT by the guard
     * @param data - the need text, already validated by CreateNeedSchema
     * @returns the created need
     */
    async createMyNeed(userId: string, data: CreateNeedSchemaType){
        const card = await this.needsRepository.findCardByUserId(userId)
        if (!card){
            throw new NotFoundException("Carte introuvable.")
        }
        await this.checkDuplicate(userId, data.text)
        // Last position on the card, null if empty
        const lastPosition = await this.needsRepository.findLastPosition(userId)
        // Add at the end: 0 if empty, else last + 1
        const need = await this.needsRepository.createNeed(userId, data.text, (lastPosition ?? - 1)+1)
        // Update the card's date
        await this.needsRepository.touchCard(userId)
        return need
    }

    /**
     * Creates a link that shares the logged-in person's card; its token is returned only once, since only its hash is stored.
     * @param userId - the id read from the JWT by the guard
     * @param data - the link's name and duration, already validated by CreateCardLinkSchema
     * @returns the created link with its token
     */
    async createMyCardLink(userId: string, data: CreateCardLinkSchemaType){
        const card = await this.needsRepository.findCardByUserId(userId)
        if (!card){
            throw new NotFoundException("Carte introuvable.")
        }
        const token = randomBytes(32).toString('base64url')
        const tokenHash = createHash('sha-256').update(token).digest('hex')

        
        const days = CARD_LINK_DAYS[data.duration]

        const expiresAt = days === null ? null : new Date(Date.now() + days * 24 * 60 * 60 * 1000)

        const link = await this.needsRepository.createCardLink(userId, data.name, tokenHash, expiresAt)
        
        return {...link, token}

    }

    /**
     * Returns the card a shared link opens, for someone who may have no account.
     * @param token - the link's token, already validated by CardLinkTokenSchema
     * @returns the owner's first name, the card's last update date and its visible needs, in card order
     */
    async findSharedCard(token: string){
        const tokenHash = createHash('sha-256').update(token).digest('hex')
        const share = await this.needsRepository.findSharedCard(tokenHash)
        if (!share){
            throw new NotFoundException("Ce lien n'est plus valable.")
        }

        const needs = await this.needsRepository.findVisibleNeeds(share.user_id)
        return { first_name: share.first_name, updated_at: share.updated_at, needs}

    }

    /**
     * Returns the links of the logged-in person that still work.
     * @param userId - the id read from the JWT by the guard
     * @returns the links, the most recent first, empty if the card is not shared
     */
    async findMyCardLinks(userId: string){
        return await this.needsRepository.findActiveCardLinks(userId)
    }

    /**
     * Updates a need of the logged-in person's card, then updates the card's date.
     * @param userId - the id read from the JWT by the guard
     * @param needId - the need's uuid, already validated by NeedIdSchema
     * @param data - the fields to change, already validated by UpdateNeedSchema
     * @returns the updated need
     */
    async updateMyNeed(userId: string, needId: string, data: UpdateNeedSchemaType){
        if (data.text){
            await this.checkDuplicate(userId, data.text, needId)
        }
        const need = await this.needsRepository.updateNeed(userId, needId, data)
        if (!need){
            throw new NotFoundException("Besoin introuvable.")
        }
        await this.needsRepository.touchCard(userId)
        return need
    }

    /**
     * Deletes a need of the logged-in person's card, then updates the card's date.
     * @param userId - the id read from the JWT by the guard
     * @param needId - the need's uuid, already validated by NeedIdSchema
     */
    async removeMyNeed(userId: string, needId: string){
        const need = await this.needsRepository.deleteNeed(userId, needId)
        if (!need){
            throw new NotFoundException("Besoin introuvable.")
        }
        await this.needsRepository.touchCard(userId)
    }

    /**
     * Stops a link that shares the logged-in person's card: it no longer opens the card.
     * @param userId - the id read from the JWT by the guard
     * @param linkId - the link's uuid, already validated by CardLinkIdSchema
     */
    async stopMyCardLink(userId: string, linkId: string){
        const card = await this.needsRepository.stopCardLink(userId, linkId)
        if (!card){
            throw new NotFoundException("Ce lien est introuvable.")
        }
    }


}