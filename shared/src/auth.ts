import z from "zod";
import { MESSAGES } from "./messages.js";

/**
 * Data a person sends to sign up.
 * Values filled by the server or the database (id, password_hash, dates, points) are not accepted here.
 */
export const SignupSchema = z.object({
    first_name: z.string().trim().min(1, MESSAGES.firstNameRequired).max(100, MESSAGES.firstNameTooLong),
    email: z.string().trim().toLowerCase().max(254, MESSAGES.emailTooLong).pipe(z.email(MESSAGES.emailInvalid)),
    password: z.string().trim().min(12, MESSAGES.passwordTooShort).max(128, MESSAGES.passwordTooLong).regex(/[0-9]/, MESSAGES.passwordDigit).regex(/[^A-Za-z0-9]/, MESSAGES.passwordSymbol),
    role: z.enum(['child', 'adult', 'parent'], MESSAGES.roleInvalid),
    life_stage: z.enum(['primary', 'middle_school', 'high_school', 'higher_ed', 'working'], MESSAGES.lifeStageInvalid).optional(),
    points_enabled: z.boolean().optional(),
    under_15: z.boolean(MESSAGES.under15Required),
    health_consent: z.literal(true, MESSAGES.healthConsentRequired),
});

/**
 * Type inferred from SignupSchema, used by the auth service.
 */
export type SignupSchemaType = z.infer<typeof SignupSchema>;