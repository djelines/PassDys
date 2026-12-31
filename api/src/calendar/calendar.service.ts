import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common"
import type { CreateAppointmentSchemaType, UpdateAppointmentSchemaType } from "@pass-dys/shared"
import { CalendarRepository } from "./calendar.repository.js"
import { ProceduresService } from "../procedures/procedures.service.js"

@Injectable()
export class CalendarService{
    constructor(private readonly calendarRepository: CalendarRepository, private readonly proceduresService: ProceduresService){}


    /**
     * Returns the appointments the logged-in person can see: their own, the ones linked to one of their procedures and the ones shared with them.
     * @param userId - the id read from the JWT by the guard
     * @returns the appointments, the earliest first, each with the first name of the person it belongs to (null for their own) and the permission of the logged-in person (owner, edit or view), empty if there are none
     */
    async findMyAppointments(userId: string){
        const visibleAppointments = await this.calendarRepository.findVisibleAppointments(userId)
        return visibleAppointments.map(({owner_id, owner_name, share_permission, ...appointment}) => ({...appointment, owner_name: owner_id === userId ? null : owner_name, permission: owner_id === userId ? 'owner' : share_permission ?? 'view'}))
    }

    /**
     * Creates an appointment for the logged-in person; if it is linked to a procedure, they must be able to edit it.
     * @param userId - the id read from the JWT by the guard
     * @param data - the appointment's title, date with its time and optional location and procedure, already validated by CreateAppointmentSchema
     * @returns the created appointment
     */
    async createMyAppointment(userId: string, data: CreateAppointmentSchemaType){
        if (data.procedure_id){
            await this.proceduresService.findAllowedProcedure(userId, data.procedure_id, 'edit')
        }
        return await this.calendarRepository.createAppointment(userId, data)
    }

    /**
     * Changes an appointment of the logged-in person, or of someone who lets them edit their appointments.
     * @param userId - the id read from the JWT by the guard
     * @param appointmentId - the appointment's uuid, already validated by AppointmentIdSchema
     * @param data - the fields to change, already validated by UpdateAppointmentSchema
     * @returns the updated appointment
     */
    async updateMyAppointment(userId: string, appointmentId: string, data: UpdateAppointmentSchemaType){
        await this.checkCanEditAppointment(userId, appointmentId)
        return await this.calendarRepository.updateAppointment(appointmentId, data)
    }

    /**
     * Deletes an appointment of the logged-in person, or of someone who lets them edit their appointments.
     * @param userId - the id read from the JWT by the guard
     * @param appointmentId - the appointment's uuid, already validated by AppointmentIdSchema
     */
    async removeMyAppointment(userId: string, appointmentId: string){
        await this.checkCanEditAppointment(userId, appointmentId)
        await this.calendarRepository.deleteAppointment(appointmentId)
    }

    /**
     * Refuses the request if a person cannot edit an appointment: not found if they cannot see it, forbidden if they can only view it.
     * @param userId - the id read from the JWT by the guard
     * @param appointmentId - the appointment's uuid, already validated by AppointmentIdSchema
     */
    async checkCanEditAppointment(userId: string, appointmentId: string){
        const visibleAppointments = await this.calendarRepository.findVisibleAppointments(userId)
        const appointment = visibleAppointments.find((visibleAppointment) => visibleAppointment.id === appointmentId)
        if (!appointment){
            throw new NotFoundException("Rendez-vous introuvable.")
        }
        if (appointment.owner_id !== userId){
            const permission = await this.calendarRepository.findAppointmentsPermission(appointment.owner_id, userId)
            if (permission !== 'edit'){
                throw new ForbiddenException("Tu peux seulement voir ce rendez-vous.")
            }
        }
    }
}
