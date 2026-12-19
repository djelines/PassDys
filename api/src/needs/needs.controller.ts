import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { NeedsService } from './needs.service.js';
import { ZBody, ZParam } from 'nest-zod/swagger';
import { z } from 'zod';
import { CreateNeedSchema, NeedIdSchema, type UpdateNeedSchemaType, type CreateNeedSchemaType, UpdateNeedSchema } from '@pass-dys/shared';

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

}