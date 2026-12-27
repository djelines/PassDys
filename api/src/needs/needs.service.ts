import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { NeedsRepository } from "./needs.repository.js";
import type { CreateNeedSchemaType, UpdateNeedSchemaType } from "@pass-dys/shared";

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

}