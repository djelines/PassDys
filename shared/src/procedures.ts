import { MESSAGES } from "./messages.js";
import z from 'zod';

/**
 * Data a person sends to create a procedure: a name and, if they want, a template and a due date.
 */
export const CreateProcedureSchema = z.object({
    name: z.string(MESSAGES.procedureNameRequired).trim().min(1, MESSAGES.procedureNameRequired).max(150, MESSAGES.procedureNameTooLong),
    template_id : z.uuid(MESSAGES.procedureTemplateIdInvalid).optional(),
    due_date : z.iso.date(MESSAGES.procedureDueDateInvalid).optional()
}); 

/**
 * Data a person sends to change a procedure.
 * Every field is optional: only the fields sent are changed; null clears the due date.
 */
export const UpdateProcedureSchema = z.object({
    name : CreateProcedureSchema.shape.name.optional(),
    due_date : CreateProcedureSchema.shape.due_date.nullable()
}).refine((data) => Object.keys(data).length > 0, MESSAGES.procedureEmpty)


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
 * Every field is optional: only the fields sent are changed; null clears the description, the due date or the person responsible.
 */
export const UpdateStepSchema = z.object({
    title : CreateStepSchema.shape.title.optional(),
    description : CreateStepSchema.shape.description.nullable(),
    due_date : CreateStepSchema.shape.due_date.nullable(),
    assignee_id : z.uuid(MESSAGES.stepAssigneeInvalid).nullable().optional()
}).refine((data) => Object.keys(data).length > 0, MESSAGES.stepEmpty)

/**
 * Where a person moves a step: the target column and the place in it, from 0 at the top.
 */
export const MoveStepSchema = z.object({
    column_id : ColumnIdSchema,
    position : z.int(MESSAGES.stepPositionInvalid).min(0, MESSAGES.stepPositionInvalid)
})

/**
 * Data a person sends to create one of their own labels: a name and one of the 8 colors of the label_color enum.
 */
export const CreateLabelSchema = z.object({
    name : z.string(MESSAGES.labelNameRequired).trim().min(1, MESSAGES.labelNameRequired).max(24, MESSAGES.labelNameTooLong),
    color : z.enum(['green', 'violet', 'blue', 'gold', 'red', 'coral', 'navy', 'grey'], MESSAGES.labelColorInvalid)
})

/**
 * Id of a label, read from the URL.
 */
export const LabelIdSchema = z.uuid(MESSAGES.labelIdInvalid);

/**
 * Data a person sends to add an item to the checklist of a step.
 */
export const CreateChecklistItemSchema = z.object({
    text : z.string(MESSAGES.checklistTextRequired).trim().min(1, MESSAGES.checklistTextRequired).max(255, MESSAGES.checklistTextTooLong)
})

/**
 * Id of a checklist item, read from the URL.
 */
export const ChecklistItemIdSchema = z.uuid(MESSAGES.checklistItemIdInvalid);

/**
 * Data a person sends to check or uncheck a checklist item.
 */
export const UpdateChecklistItemSchema = z.object({
    done : z.boolean(MESSAGES.checklistDoneInvalid)
})

/**
 * Type inferred from CreateProcedureSchema, used by the procedures service.
 */
export type CreateProcedureSchemaType = z.infer<typeof CreateProcedureSchema>;

/**
 * Type inferred from UpdateProcedureSchema, used by the procedures service and repository.
 */
export type UpdateProcedureSchemaType = z.infer<typeof UpdateProcedureSchema>;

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
 * Type inferred from CreateLabelSchema, used by the procedures service and repository.
 */
export type CreateLabelSchemaType = z.infer<typeof CreateLabelSchema>;

/**
 * Type inferred from CreateChecklistItemSchema, used by the procedures service and repository.
 */
export type CreateChecklistItemSchemaType = z.infer<typeof CreateChecklistItemSchema>;

/**
 * Type inferred from UpdateChecklistItemSchema, used by the procedures service.
 */
export type UpdateChecklistItemSchemaType = z.infer<typeof UpdateChecklistItemSchema>;
