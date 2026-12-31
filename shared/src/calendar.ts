import z from "zod";
import { MESSAGES } from "./messages.js";
import { ProcedureIdSchema } from "./procedures.js";

/**
 * Data a person sends to create an appointment: a title, a date with its time and, if they want, a location and a linked procedure.
 */
export const CreateAppointmentSchema = z.object({
    title : z.string(MESSAGES.appointmentTitleRequired).trim().min(1, MESSAGES.appointmentTitleRequired).max(150, MESSAGES.appointmentTitleTooLong),
    starts_at : z.iso.datetime({ offset: true, error: MESSAGES.appointmentStartsAtInvalid }), 
    location : z.string().trim().max(255, MESSAGES.appointmentLocationTooLong).optional(), 
    procedure_id : ProcedureIdSchema.optional()
})

/**
 * Data a person sends to change an appointment.
 * Every field is optional: only the fields sent are changed; null clears the location.
 */
export const UpdateAppointmentSchema = z.object({
    title : CreateAppointmentSchema.shape.title.optional(),
    starts_at : CreateAppointmentSchema.shape.starts_at.optional(),
    location : CreateAppointmentSchema.shape.location.nullable()
}).refine((data) => Object.keys(data).length > 0, MESSAGES.appointmentEmpty)

/**
 * Id of an appointment, read from the URL.
 */
export const AppointmentIdSchema = z.uuid(MESSAGES.appointmentIdInvalid);

/**
 * Type inferred from CreateAppointmentSchema, used by the calendar service.
 */
export type CreateAppointmentSchemaType = z.infer<typeof CreateAppointmentSchema>;

/**
 * Type inferred from UpdateAppointmentSchema, used by the calendar service.
 */
export type UpdateAppointmentSchemaType = z.infer<typeof UpdateAppointmentSchema>;
