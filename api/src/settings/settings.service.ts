import { Injectable, NotFoundException } from "@nestjs/common";
import { SettingsRepository } from "./settings.repository.js";
import type { UpdateSettingsSchemaType } from "@pass-dys/shared";

@Injectable()
export class SettingsService {
    constructor(private readonly settingsRepository: SettingsRepository) {}

    /**
     * Returns the settings of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @returns the user's settings, without user_id and updated_at
     */
    async findMySettings(userId: string) {
        const userSettings = await this.settingsRepository.findSettingsByUserId(userId);
        if (!userSettings){
            throw new NotFoundException("Réglages introuvables.")
        }
        return userSettings
    }

    /**
     * Changes the settings of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param data - the settings to change, already validated by UpdateSettingsSchema
     * @returns the updated settings
     */
    async updateMySettings(userId: string, data: UpdateSettingsSchemaType){
        const userSetting = await this.settingsRepository.updateSettingsByUserId(userId, data)
        if (!userSetting){
            throw new NotFoundException("Réglages introuvables.")
        }
        return userSetting
    }
}