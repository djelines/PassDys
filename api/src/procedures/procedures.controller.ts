import { CreateProcedureSchema, ProcedureIdSchema, type CreateProcedureSchemaType } from '@pass-dys/shared';
import z from 'zod';
import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ProceduresService } from './procedures.service.js';
import { ZBody, ZParam } from 'nest-zod/swagger';

@ApiTags('procedures')
@Controller('procedures')
export class ProceduresController{
    constructor(private readonly proceduresService:ProceduresService){}

    /**
     * Returns the procedures of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @returns the person's procedures, the most recently updated first
     */
    @Get()
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMine(@Req() req: {user : {userId: string}}){
        return this.proceduresService.findMine(req.user.userId)
    }

    /**
     * Returns one procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @returns the procedure
     */
    @Get(':id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findOneMine(@Req() req: {user : {userId : string}}, 
        @ZParam('id', ProcedureIdSchema,{
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string
        ){
            
        return this.proceduresService.findOneMine(req.user.userId, id)
        
    }
    

    /**
     * Creates a procedure owned by the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the procedure's name, validated by CreateProcedureSchema
     * @returns the created procedure
     */
    @Post()
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMine(@Req() req: {user : {userId: string}}, 
        @ZBody(CreateProcedureSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateProcedureSchemaType
        ){
        
        return this.proceduresService.createMine(req.user.userId, body) 
    }

    /**
     * Renames a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param body - the new name, validated by CreateProcedureSchema
     * @returns the updated procedure
     */
    @Patch(':id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMine(@Req() req:{user : {userId: string}},
    @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZBody(CreateProcedureSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateProcedureSchemaType
        ){
        return this.proceduresService.updateMine(req.user.userId, id, body)
    }


    /**
     * Deletes a procedure of the person who sent a valid token, with its steps.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     */
    @Delete(':id')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMine(@Req() req: {user: {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: { 
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string
    ){
        return this.proceduresService.removeMine(req.user.userId, id)
    }

}
