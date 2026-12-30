import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { SharingService } from './sharing.service.js';
import { ZBody, ZParam } from 'nest-zod/swagger';
import { z } from 'zod';
import { CreateInvitationSchema, InvitationIdSchema, InvitationTokenSchema, ProcedureIdSchema, ShareProcedureSchema, UpdateInvitationSchema, type CreateInvitationSchemaType, type ShareProcedureSchemaType, type UpdateInvitationSchemaType } from '@pass-dys/shared';

@ApiTags('sharing')
@Controller('sharing')
export class SharingController{
    constructor(private readonly sharingService: SharingService){}

    /**
     * Returns the invitation a link opens; public, so a person without an account can read it.
     * @param token - the invitation's token, read from the URL and validated by InvitationTokenSchema
     * @returns the owner's first name, the masked email, the general permission, what is shared and how many procedures are shared one by one, never their names
     */
    @Get('invitations/:token')
    @Throttle({ default: { limit: 30 } })
    findInvitation(
    @ZParam('token', InvitationTokenSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        token: string
    ){
        return this.sharingService.findInvitation(token)
    }

    /**
     * Returns the people the person who sent a valid token invited to their space.
     * @param req - the request, where the JWT guard put the user id
     * @returns the invitations, accepted or not, the most recent first
     */
    @Get('invitations')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyInvitations(@Req() req: {user : {userId: string}}){
        return this.sharingService.findMyInvitations(req.user.userId)
    }

    /**
     * Invites someone to the space of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the invited email, the permission and what is shared, validated by CreateInvitationSchema
     * @returns the invitation with its token, shown only once
     */
    @Post('invitations')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyInvitation(@Req() req: {user : {userId: string}}, 
    @ZBody(CreateInvitationSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: CreateInvitationSchemaType
    ){
        return this.sharingService.createMyInvitation(req.user.userId, body)
        
    }

    /**
     * Changes the permission or what is shared in an invitation of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the invitation's uuid, read from the URL and validated by InvitationIdSchema
     * @param body - the fields to change, validated by UpdateInvitationSchema
     * @returns the updated invitation
     */
    @Patch('invitations/:id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMyInvitation(@Req() req: {user : {userId: string}}, 
    @ZParam('id', InvitationIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string,
    @ZBody(UpdateInvitationSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: UpdateInvitationSchemaType
    ){
        return this.sharingService.updateMyInvitation(req.user.userId, id, body)
    }

    /**
     * Removes an invitation of the person who sent a valid token; the invited person loses access.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the invitation's uuid, read from the URL and validated by InvitationIdSchema
     */
    @Delete('invitations/:id')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyInvitation(@Req() req: {user : {userId: string}}, 
    @ZParam('id', InvitationIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string
    ){
        return this.sharingService.removeMyInvitation(req.user.userId, id)
    }

    /**
     * Accepts an invitation for the person who sent a valid token, if it was sent to their email.
     * @param req - the request, where the JWT guard put the user id
     * @param token - the invitation's token, read from the URL and validated by InvitationTokenSchema
     */
    @Post('invitations/:token/accept')
    @HttpCode(204)
    @Throttle({ default: { limit: 30 } })
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    acceptInvitation(@Req() req: {user : {userId: string}}, 
    @ZParam('token', InvitationTokenSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        token: string
    ){
        return this.sharingService.acceptInvitation(req.user.userId, token)
    }

    /**
     * Returns the people who can access a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @returns the invitations with the permission on this procedure, the most recent first, empty if nobody has access
     */
    @Get('procedures/:id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyProcedureShares(@Req() req: {user : {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string
    ){
        return this.sharingService.findMyProcedureShares(req.user.userId, id)
    }

    /**
     * Shares a single procedure of the person who sent a valid token with an email.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param body - the invited email and the permission on this procedure, validated by ShareProcedureSchema
     * @returns the shared procedure's id and permission, with the invitation's token if the person still has to accept
     */
    @Post('procedures/:id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    shareMyProcedure(@Req() req: {user : {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string,
    @ZBody(ShareProcedureSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: ShareProcedureSchemaType
    ){
        return this.sharingService.shareMyProcedure(req.user.userId, id, body)
    }

    /**
     * Stops sharing a single procedure of the person who sent a valid token with someone.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param invitationId - the invitation's uuid, read from the URL and validated by InvitationIdSchema
     */
    @Delete('procedures/:id/invitations/:invitationId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyProcedureShare(@Req() req: {user : {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string,
    @ZParam('invitationId', InvitationIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        invitationId: string
    ){
        return this.sharingService.removeMyProcedureShare(req.user.userId, id, invitationId)
    }
    
    

    
}