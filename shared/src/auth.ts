import z from "zod";
import { MESSAGES } from "./messages.js";

/**
 * Data a person sends to sign up.
 * Values filled by the server or the database (id, password_hash, dates, points) are not accepted here.
 */
export const SignupSchema = z.object({
    first_name: z.string(MESSAGES.firstNameRequired).trim().min(1, MESSAGES.firstNameRequired).max(100, MESSAGES.firstNameTooLong),
    email: z.string(MESSAGES.emailRequired).trim().toLowerCase().min(1, MESSAGES.emailRequired).max(254, MESSAGES.emailTooLong).pipe(z.email(MESSAGES.emailInvalid)),
    password: z.string(MESSAGES.passwordRequired).trim().min(12, MESSAGES.passwordTooShort).max(128, MESSAGES.passwordTooLong).regex(/[0-9]/, MESSAGES.passwordDigit).regex(/[^A-Za-z0-9]/, MESSAGES.passwordSymbol),
    role: z.enum(['child', 'adult', 'parent'], MESSAGES.roleInvalid),
    life_stage: z.enum(['primary', 'middle_school', 'high_school', 'higher_ed', 'working'], MESSAGES.lifeStageInvalid).optional(),
    points_enabled: z.boolean().optional(),
    under_15: z.boolean(MESSAGES.under15Required),
    difficulties: z.array(z.enum(['read', 'write', 'count', 'speak', 'organize'], MESSAGES.difficultiesInvalid)).refine((v) => new Set(v).size === v.length, MESSAGES.difficultiesDuplicate).default([]),
    settings: z.object({
        font: z.enum(['atkinson', 'figtree', 'opendyslexic'], MESSAGES.fontInvalid).optional(),
        text_size: z.enum(['normal', 'large', 'extra_large'], MESSAGES.textSizeInvalid).optional(),
        spacing: z.enum(['normal', 'wide', 'extra_wide'], MESSAGES.spacingInvalid).optional(),
        high_contrast: z.boolean(MESSAGES.highContrastInvalid).optional(),
        sound: z.boolean(MESSAGES.soundInvalid).optional(),
        voice_speed: z.enum(['slow', 'normal', 'fast'], MESSAGES.voiceSpeedInvalid).optional(),
    }).default({}),
    health_consent: z.literal(true, MESSAGES.healthConsentRequired),
});

/**
 * Data a person sends to log in.
 * The password is only checked against its hash: no signup rules here.
 */
export const LoginSchema = z.object({
    email: z.string(MESSAGES.emailRequired).trim().toLowerCase().min(1, MESSAGES.emailRequired).max(254, MESSAGES.emailTooLong).pipe(z.email(MESSAGES.emailInvalid)),
    password: z.string(MESSAGES.passwordRequired).trim().min(1, MESSAGES.passwordRequired).max(128, MESSAGES.passwordTooLong),
});

/**
 * Data a person sends to change their profile: only the first name for now.
 */
export const UpdateProfileSchema = z.object({
    first_name: z.string(MESSAGES.firstNameRequired).trim().min(1, MESSAGES.firstNameRequired).max(100, MESSAGES.firstNameTooLong),
})
/**
 * Type inferred from SignupSchema, used by the auth service.
 */
export type SignupSchemaType = z.infer<typeof SignupSchema>;

/**
 * Type inferred from LoginSchema, used by the auth service.
 */
export type LoginSchemaType = z.infer<typeof LoginSchema>;

/**
 * Type inferred from UpdateProfileSchema, used by the auth service.
 */
export type UpdateProfileSchemaType = z.infer<typeof UpdateProfileSchema>; 