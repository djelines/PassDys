import z from "zod";
import { MESSAGES } from "./messages.js";
import type { SignupSchemaType } from "./auth.js";

/**
 * Needs suggested for each difficulty, copied into the person's need card at signup.
 * Curated list: the same for everyone, never changed in the app.
 */
export const NEED_SUGGESTIONS: Record<SignupSchemaType["difficulties"][number], string[]> = {
    read: ["Recevoir les documents à l'avance", "Avoir les consignes à l'oral ou en audio", "Des documents en police plus grande et aérée"],
    write: ["Pouvoir utiliser un ordinateur pour écrire", "Pouvoir utiliser un correcteur d'orthographe", "Recevoir une copie des notes ou du compte rendu"],
    count: ["Pouvoir utiliser une calculatrice", "Avoir un aide-mémoire des formules"],
    speak: ["Pouvoir répondre par écrit plutôt qu'à l'oral", "Ne pas parler devant le groupe sans préparation"],
    organize: ["Recevoir les échéances par écrit", "Une consigne à la fois", "Plus de temps pour les évaluations"],
};

/**
 * Data a person sends to write a new need on their card.
 */
export const CreateNeedSchema = z.object({
    text: z.string(MESSAGES.needTextRequired).trim().min(1, MESSAGES.needTextRequired).max(255, MESSAGES.needTextTooLong),
});

/**
 * Id of a need, read from the URL.
 */
export const NeedIdSchema = z.uuid(MESSAGES.needIdInvalid);

/**
 * Data a person sends to change one of their needs.
 * Every field is optional: only the fields sent are changed.
 */
export const UpdateNeedSchema = z.object({
    text: CreateNeedSchema.shape.text.optional(),
    visible: z.boolean(MESSAGES.needVisibleInvalid).optional(),
}).refine((data) => Object.keys(data).length > 0, MESSAGES.needEmpty);

/**
 * Type inferred from CreateNeedSchema, used by the needs service.
 */
export type CreateNeedSchemaType = z.infer<typeof CreateNeedSchema>;

/**
 * Type inferred from UpdateNeedSchema, used by the needs service.
 */
export type UpdateNeedSchemaType = z.infer<typeof UpdateNeedSchema>;
