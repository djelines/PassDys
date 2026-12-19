import { MESSAGES } from "./messages.js";
import z from 'zod';

/**
 * Data a person sends to create or rename a procedure.
 */
export const CreateProcedureSchema = z.object({
    name: z.string(MESSAGES.procedureNameRequired).trim().min(1, MESSAGES.procedureNameRequired).max(150, MESSAGES.procedureNameTooLong),
}); 


/**
 * Data a person sends to add a column to a procedure's board.
 */
export const CreateColumnSchema = z.object({
    name: z.string(MESSAGES.columnNameRequired).trim().min(1, MESSAGES.columnNameRequired).max(150, MESSAGES.columnNameTooLong),
})

/**
 * Id of a procedure, read from the URL.
 */
export const ProcedureIdSchema = z.uuid(MESSAGES.procedureIdInvalid);

/**
 * Id of a board column, read from the URL.
 */
export const ColumnIdSchema = z.uuid(MESSAGES.columnIdInvalid);

/**
 * Type inferred from CreateProcedureSchema, used by the procedures service.
 */
export type CreateProcedureSchemaType = z.infer<typeof CreateProcedureSchema>;

/**
 * Type inferred from CreateColumnSchema, used by the procedures service.
 */
export type CreateColumnSchemaType = z.infer<typeof CreateColumnSchema>; 
