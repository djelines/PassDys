import { Inject, Injectable } from "@nestjs/common";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DB } from "../db/db.module.js";
import * as schema from "../db/schema/index.js";
import { appointments, space_shares, users } from "../db/schema/index.js";
import type { CreateAppointmentSchemaType, UpdateAppointmentSchemaType } from "@pass-dys/shared";
import { and, asc, eq, inArray, isNotNull, isNull, or } from "drizzle-orm";

const appointmentColumns = {
    id: appointments.id,
    title: appointments.title,
    starts_at: appointments.starts_at,
    location: appointments.location,
    procedure_id: appointments.procedure_id,
    created_at: appointments.created_at,
}

@Injectable()
export class CalendarRepository{
    constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>){}
    
    /**
     * Returns the appointments a user can see: their own, the ones linked to a procedure shared with them and, without a procedure, the ones of people who share their appointments with them.
     * @param userId - the user's uuid, read from the JWT
     * @param sharedProcedureIds - the uuids of the procedures shared with the user, already checked by the service
     * @returns the appointments with the id and the first name of the person each one belongs to and the permission they gave (null if they do not share their appointments), the earliest first, empty if there are none
     */
    async findVisibleAppointments(userId: string, sharedProcedureIds: string[]){
        return await this.db.select({...appointmentColumns, owner_id : users.id, owner_name : users.first_name, share_permission : space_shares.permission}).from(appointments).innerJoin(users, eq(users.id, appointments.user_id)).leftJoin(space_shares, and(eq(space_shares.owner_id, appointments.user_id), eq(space_shares.invitee_id, userId), isNotNull(space_shares.accepted_at), eq(space_shares.share_appointments , true))).where( or(eq(appointments.user_id, userId), inArray(appointments.procedure_id, sharedProcedureIds), and(isNull(appointments.procedure_id), isNotNull(space_shares.id)))).orderBy(asc(appointments.starts_at))
    }




    /**
     * Inserts an appointment for a user.
     * @param ownerId - the uuid of the person the appointment belongs to, chosen by the service
     * @param data - the appointment's title, date with its time and optional location and procedure, already validated by CreateAppointmentSchema
     * @returns the created appointment
     */
    async createAppointment(ownerId: string, data: CreateAppointmentSchemaType){
        const [appointment] = await this.db.insert(appointments).values({...data, user_id: ownerId, starts_at: new Date(data.starts_at)}).returning(appointmentColumns)
        return appointment
    }

    /**
     * Changes an appointment; the fields left out keep their value.
     * @param appointmentId - the appointment's uuid, already checked by the service
     * @param data - the fields to change, already validated by UpdateAppointmentSchema; null clears the location
     * @returns the updated appointment
     */
    async updateAppointment(appointmentId: string, data: UpdateAppointmentSchemaType){
        const startsAt = data.starts_at ? new Date(data.starts_at) : undefined
        const [updatedAppointment] = await this.db.update(appointments).set({...data, starts_at: startsAt}).where(eq(appointments.id, appointmentId)).returning(appointmentColumns)
        return updatedAppointment
    }

    /**
     * Deletes an appointment.
     * @param appointmentId - the appointment's uuid, already checked by the service
     */
    async deleteAppointment(appointmentId: string){
        await this.db.delete(appointments).where(eq(appointments.id, appointmentId))
    }
}
