import z from "zod";
import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AuthGuard } from "@nestjs/passport";
import { ZBody, ZParam } from "nest-zod/swagger";
import { AppointmentIdSchema, CreateAppointmentSchema, type CreateAppointmentSchemaType, UpdateAppointmentSchema, type UpdateAppointmentSchemaType } from "@pass-dys/shared";
import { CalendarService } from "./calendar.service.js";



@ApiTags("calendar")
@Controller("appointments")
export class CalendarController{
    constructor (private readonly calendarService: CalendarService){}

    /**
     * Returns the appointments the person who sent a valid token can see.
     * @param req - the request, where the JWT guard put the user id
     * @returns the appointments, the earliest first, each with the first name of the person it belongs to (null for their own) and the permission: owner, edit or view
     */
    @Get()
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    findMyAppointments(@Req() req: {user : {userId: string}}){
        return this.calendarService.findMyAppointments(req.user.userId)
    }

    /**
     * Creates an appointment for the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the appointment's title, date with its time and optional location and procedure, validated by CreateAppointmentSchema
     * @returns the created appointment
     */
    @Post()
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    createMyAppointment(@Req() req: {user : {userId: string}}, 
    @ZBody(CreateAppointmentSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateAppointmentSchemaType
        ){
        
        return this.calendarService.createMyAppointment(req.user.userId, body) 
    }

    /**
     * Changes an appointment the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param appointmentId - the appointment's uuid, read from the URL and validated by AppointmentIdSchema
     * @param body - the fields to change, validated by UpdateAppointmentSchema
     * @returns the updated appointment
     */
    @Patch(":id")
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    updateMyAppointment(@Req() req: {user : {userId: string}},
    @ZParam("id", AppointmentIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            appointmentId: string,
    @ZBody(UpdateAppointmentSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: UpdateAppointmentSchemaType
        ){
        return this.calendarService.updateMyAppointment(req.user.userId, appointmentId, body)
    }

    /**
     * Deletes an appointment the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param appointmentId - the appointment's uuid, read from the URL and validated by AppointmentIdSchema
     */
    @Delete(":id")
    @HttpCode(204)
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    removeMyAppointment(@Req() req: {user : {userId: string}},
    @ZParam("id", AppointmentIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            appointmentId: string
        ){
        return this.calendarService.removeMyAppointment(req.user.userId, appointmentId)
    }
}