import z from "zod";
import { MESSAGES } from "./messages.js";

/**
 * Data a person sends to invite someone to their space: an email, a permission and at least one thing to share.
 */
export const CreateInvitationSchema = z.object({
    email: z.string(MESSAGES.emailRequired).trim().toLowerCase().min(1, MESSAGES.emailRequired).max(254, MESSAGES.emailTooLong).pipe(z.email(MESSAGES.emailInvalid)),
    permission : z.enum(['view', 'edit'], MESSAGES.invitationPermissionInvalid),
    share_procedures : z.boolean(MESSAGES.invitationShareInvalid).default(false), 
    share_appointments : z.boolean(MESSAGES.invitationShareInvalid).default(false), 
    share_documents: z.boolean(MESSAGES.invitationShareInvalid).default(false), 
}).refine((data) => data.share_procedures || data.share_appointments || data.share_documents, MESSAGES.invitationEmpty);

/**
 * Data a person sends to change what someone can see or do in their space.
 * Every field is optional: only the fields sent are changed.
 */
export const UpdateInvitationSchema = z.object({
    permission : z.enum(['view', 'edit'], MESSAGES.invitationPermissionInvalid).optional(),
    share_procedures : z.boolean(MESSAGES.invitationShareInvalid).optional(), 
    share_appointments : z.boolean(MESSAGES.invitationShareInvalid).optional(),
    share_documents: z.boolean(MESSAGES.invitationShareInvalid).optional(),
}).refine((data) => Object.keys(data).length > 0, MESSAGES.invitationUpdateEmpty);

/**
 * Data a person sends to share a single procedure: an email and the permission on this procedure.
 */
export const ShareProcedureSchema = z.object({
    email: z.string(MESSAGES.emailRequired).trim().toLowerCase().min(1, MESSAGES.emailRequired).max(254, MESSAGES.emailTooLong).pipe(z.email(MESSAGES.emailInvalid)),
    permission : z.enum(['view', 'edit'], MESSAGES.invitationPermissionInvalid),
});

/**
 * Token of an invitation, read from the URL.
 */
export const InvitationTokenSchema = z.string(MESSAGES.cardLinkTokenInvalid).length(43, MESSAGES.cardLinkTokenInvalid);

/**
 * Id of an invitation, read from the URL.
 */
export const InvitationIdSchema = z.uuid(MESSAGES.invitationIdInvalid);

/**
 * Type inferred from CreateInvitationSchema, used by the sharing service.
 */
export type CreateInvitationSchemaType = z.infer<typeof CreateInvitationSchema>;

/**
 * Type inferred from UpdateInvitationSchema, used by the sharing service.
 */
export type UpdateInvitationSchemaType = z.infer<typeof UpdateInvitationSchema>;

/**
 * Type inferred from ShareProcedureSchema, used by the sharing service.
 */
export type ShareProcedureSchemaType = z.infer<typeof ShareProcedureSchema>;
