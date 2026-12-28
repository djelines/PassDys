import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { NeedsService } from './needs.service.js';
import { ZBody, ZParam } from 'nest-zod/swagger';
import { z } from 'zod';
import { CreateNeedSchema, NeedIdSchema, type UpdateNeedSchemaType, type CreateNeedSchemaType, UpdateNeedSchema, CreateCardLinkSchema, type CreateCardLinkSchemaType, CardLinkTokenSchema, CardLinkIdSchema } from '@pass-dys/shared';

@ApiTags('needs')
@Controller('needs')
export class NeedsController{
    constructor(private readonly needsService: NeedsService){}

    /**
     * Returns the need card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @returns the card's last update date and all its needs, in card order
     */
    @Get()
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyCard(@Req() req: {user : {userId: string}}){
        return this.needsService.findMyCard(req.user.userId)
    }

    /**
     * Returns the need card a shared link opens; public, so a person without an account can read it.
     * @param token - the link's token, read from the URL and validated by CardLinkTokenSchema
     * @returns the owner's first name, the card's last update date and its visible needs
     */
    @Get('shared/:token')
    @Throttle({ default: { limit: 30 } })
    findSharedCard(
    @ZParam('token', CardLinkTokenSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        token: string
    ){
        return this.needsService.findSharedCard(token)
    }

    /**
     * Returns the links that currently share the need card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @returns the links that still work, the most recent first
     */
    @Get('links')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyCardLinks(@Req() req: {user : {userId: string}}){
        return this.needsService.findMyCardLinks(req.user.userId)
    }

    /**
     * Writes a new need at the end of the card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the need text, validated by CreateNeedSchema
     * @returns the created need
     */
    @Post()
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyNeed(@Req() req: {user : {userId: string}}, 
    @ZBody(CreateNeedSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: CreateNeedSchemaType
    ){
        return this.needsService.createMyNeed(req.user.userId, body)
        
    }

    /**
     * Creates a link that shares the need card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the link's name and duration, validated by CreateCardLinkSchema
     * @returns the created link with its token, shown only once
     */
    @Post('links')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyCardLink(@Req() req: {user : {userId: string}}, 
    @ZBody(CreateCardLinkSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: CreateCardLinkSchemaType
    ){
        return this.needsService.createMyCardLink(req.user.userId, body)
        
    }
    


    /**
     * Updates a need of the card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the need's uuid, read from the URL and validated by NeedIdSchema
     * @param body - the fields to change, validated by UpdateNeedSchema
     * @returns the updated need
     */
    @Patch(':id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMyNeed(@Req() req: {user : {userId: string}},
    @ZParam('id', NeedIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
            
        })
        id:string,
        @ZBody(UpdateNeedSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: UpdateNeedSchemaType
    ){
        return this.needsService.updateMyNeed(req.user.userId, id ,body)
    }

    /**
     * Deletes a need of the card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the need's uuid, read from the URL and validated by NeedIdSchema
     */
    @Delete(':id')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyNeed(@Req() req: {user : {userId: string}},
    @ZParam('id', NeedIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id:string,
    ){
        return this.needsService.removeMyNeed(req.user.userId, id )
    }


    /**
     * Stops a link that shares the need card of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the link's uuid, read from the URL and validated by CardLinkIdSchema
     */
    @Delete('links/:id')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    stopMyCardLink(@Req() req: {user : {userId: string}},
    @ZParam('id', CardLinkIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id:string,
    ){
        return this.needsService.stopMyCardLink(req.user.userId, id )
    }
}