import z from "zod";
import { MESSAGES } from "./messages.js";

/**
 * Data a person sends to change their settings.
 * Every field is optional: only the fields sent are changed.
 */
export const UpdateSettingsSchema = z.object({
    font: z.enum(['atkinson', 'figtree', 'opendyslexic'], MESSAGES.fontInvalid).optional(),
    text_size: z.enum(['normal', 'large', 'extra_large'], MESSAGES.textSizeInvalid).optional(),
    spacing: z.enum(['normal', 'wide', 'extra_wide'], MESSAGES.spacingInvalid).optional(),
    high_contrast: z.boolean(MESSAGES.highContrastInvalid).optional(),
    theme: z.enum(['light', 'dark', 'auto'], MESSAGES.themeInvalid).optional(),
    sound: z.boolean(MESSAGES.soundInvalid).optional(),
    voice_speed: z.enum(['slow', 'normal', 'fast'], MESSAGES.voiceSpeedInvalid).optional(),
    reading_guide: z.enum(['none', 'ruler', 'mask'], MESSAGES.readingGuideInvalid).optional(),
    underlined_links: z.boolean(MESSAGES.underlinedLinksInvalid).optional(),
    large_cursor: z.boolean(MESSAGES.largeCursorInvalid).optional(),
    reduced_motion: z.boolean(MESSAGES.reducedMotionInvalid).optional(),
    app_reminders: z.boolean(MESSAGES.appRemindersInvalid).optional(),
    email_reminders: z.boolean(MESSAGES.emailRemindersInvalid).optional(),
}).refine((data) => Object.keys(data).length > 0, MESSAGES.settingsEmpty);

/**
 * Type inferred from UpdateSettingsSchema, used by the settings service.
 */
export type UpdateSettingsSchemaType = z.infer<typeof UpdateSettingsSchema>;
