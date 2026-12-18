import { MESSAGES } from "./messages.js";
import z from 'zod';

/**
 * Data a person sends to create or rename a procedure.
 */
export const CreateProcedureSchema = z.object({
    name: z.string(MESSAGES.procedureNameRequired).trim().min(1, MESSAGES.procedureNameRequired).max(150, MESSAGES.procedureNameTooLong),
}); 

/**
 * Id of a procedure, read from the URL.
 */
export const ProcedureIdSchema = z.uuid(MESSAGES.procedureIdInvalid);

/**
 * Type inferred from CreateProcedureSchema, used by the procedures service.
 */
export type CreateProcedureSchemaType = z.infer<typeof CreateProcedureSchema>;