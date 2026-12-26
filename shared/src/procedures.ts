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
 * Data a person sends to add a step to a column of a procedure's board.
 */
export const CreateStepSchema = z.object({
    title : z.string(MESSAGES.stepTitleRequired).trim().min(1, MESSAGES.stepTitleRequired).max(150, MESSAGES.stepTitleTooLong),
    column_id : ColumnIdSchema,
    description : z.string().trim().max(2000, MESSAGES.stepDescriptionTooLong).optional(),
    due_date : z.iso.date(MESSAGES.stepDueDateInvalid).optional()
})

/**
 * Id of a step, read from the URL.
 */
export const StepIdSchema = z.uuid(MESSAGES.stepIdInvalid);

/**
 * Data a person sends to change a step.
 * Every field is optional: only the fields sent are changed; null clears the description or the due date.
 */
export const UpdateStepSchema = z.object({
    title : CreateStepSchema.shape.title.optional(),
    description : CreateStepSchema.shape.description.nullable(),
    due_date : CreateStepSchema.shape.due_date.nullable()
}).refine((data) => Object.keys(data).length > 0, MESSAGES.stepEmpty)

/**
 * Where a person moves a step: the target column and the place in it, from 0 at the top.
 */
export const MoveStepSchema = z.object({
    column_id : ColumnIdSchema,
    position : z.int(MESSAGES.stepPositionInvalid).min(0, MESSAGES.stepPositionInvalid)
})

/**
 * Label of a step, read from the URL: one of the fixed labels of the step_label enum.
 */
export const StepLabelSchema = z.enum(['documents', 'appointment', 'mail', 'urgent'], MESSAGES.stepLabelInvalid);

/**
 * Type inferred from CreateProcedureSchema, used by the procedures service.
 */
export type CreateProcedureSchemaType = z.infer<typeof CreateProcedureSchema>;

/**
 * Type inferred from CreateColumnSchema, used by the procedures service.
 */
export type CreateColumnSchemaType = z.infer<typeof CreateColumnSchema>;

/**
 * Type inferred from CreateStepSchema, used by the procedures service.
 */
export type CreateStepSchemaType = z.infer<typeof CreateStepSchema>;

/**
 * Type inferred from UpdateStepSchema, used by the procedures service.
 */
export type UpdateStepSchemaType = z.infer<typeof UpdateStepSchema>;

/**
 * Type inferred from MoveStepSchema, used by the procedures service.
 */
export type MoveStepSchemaType = z.infer<typeof MoveStepSchema>;

/**
 * Type inferred from StepLabelSchema, used by the procedures repository and service.
 */
export type StepLabelSchemaType = z.infer<typeof StepLabelSchema>;
