import { Inject, Injectable } from '@nestjs/common';
import { DB } from '../db/db.module.js';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../db/schema/index.js';
import { settings } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import type { UpdateSettingsSchemaType } from '@pass-dys/shared';

const settingColumns = {
  font: settings.font,
  text_size: settings.text_size,
  spacing: settings.spacing,
  high_contrast: settings.high_contrast,
  theme: settings.theme,
  sound: settings.sound,
  voice_speed: settings.voice_speed,
  reading_guide: settings.reading_guide,
  underlined_links: settings.underlined_links,
  large_cursor: settings.large_cursor,
  reduced_motion: settings.reduced_motion,
  app_reminders: settings.app_reminders,
  email_reminders: settings.email_reminders,
};

@Injectable()
export class SettingsRepository {
    constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>) {}

    /**
     * Returns the reading and reminder settings of a user, or undefined.
     * @param userId - the user's uuid, read from the JWT
     * @returns the user's settings, or undefined if the user has no settings row
     */
    async findSettingsByUserId(userId: string) {
        const [userSetting] = await this.db.select(settingColumns).from(settings).where(eq(settings.user_id, userId)).limit(1);
        return userSetting;
    }

    /**
     * Changes only the settings sent, then returns all the user's settings.
     * @param userId - the user's uuid, read from the JWT
     * @param data - the settings to change, already validated by UpdateSettingsSchema
     * @returns the updated settings, or undefined if the user has no settings row
     */
    async updateSettingsByUserId(userId: string, data: UpdateSettingsSchemaType){
        const [userSetting] = await this.db.update(settings).set(data).where(eq(settings.user_id, userId)).returning(settingColumns);
        return userSetting; 
    }
}