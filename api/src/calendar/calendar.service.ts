import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common"
import type { CreateAppointmentSchemaType, UpdateAppointmentSchemaType } from "@pass-dys/shared"
import { CalendarRepository } from "./calendar.repository.js"
import { ProceduresService } from "../procedures/procedures.service.js"

@Injectable()
export class CalendarService{
    constructor(private readonly calendarRepository: CalendarRepository, private readonly proceduresService: ProceduresService){}


    /**
     * Returns the appointments the logged-in person can see: their own and the ones shared with them. An appointment linked to a procedure follows the permission of this procedure, the others follow the sharing of appointments.
     * @param userId - the id read from the JWT by the guard
     * @returns the appointments, the earliest first, each with the first name of the person it belongs to (null for their own) and the permission of the logged-in person (owner, edit or view), empty if there are none
     */
    async findMyAppointments(userId: string){
        const sharedProcedures = await this.proceduresService.findProceduresSharedWithMe(userId)
        const visibleAppointments = await this.calendarRepository.findVisibleAppointments(userId, sharedProcedures.map((procedure) => procedure.id))
        return visibleAppointments.map(({owner_id, owner_name, share_permission, ...appointment}) => {
            if (owner_id === userId){
                return {...appointment, owner_name: null, permission: 'owner'}
            }
            const linkedProcedure = sharedProcedures.find((procedure) => procedure.id === appointment.procedure_id)
            const permission = linkedProcedure ? linkedProcedure.permission : share_permission
            return {...appointment, owner_name, permission}
        })
    }

    /**
     * Creates an appointment. Linked to a procedure, it belongs to the procedure's owner, and the logged-in person must be able to edit this procedure; without a procedure, it belongs to the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param data - the appointment's title, date with its time and optional location and procedure, already validated by CreateAppointmentSchema
     * @returns the created appointment
     */
    async createMyAppointment(userId: string, data: CreateAppointmentSchemaType){
        if (!data.procedure_id){
            return await this.calendarRepository.createAppointment(userId, data)
        }
        await this.proceduresService.findAllowedProcedure(userId, data.procedure_id, 'edit')
        const [procedureOwner] = await this.proceduresService.findPeopleByProcedure(data.procedure_id)
        return await this.calendarRepository.createAppointment(procedureOwner.id, data)
    }

    /**
     * Changes an appointment the logged-in person owns or can edit.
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
     * Deletes an appointment the logged-in person owns or can edit.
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
        const visibleAppointments = await this.findMyAppointments(userId)
        const appointment = visibleAppointments.find((visibleAppointment) => visibleAppointment.id === appointmentId)
        if (!appointment){
            throw new NotFoundException("Rendez-vous introuvable.")
        }
        if (appointment.permission === 'view'){
            throw new ForbiddenException("Tu peux seulement voir ce rendez-vous.")
        }
    }
}
