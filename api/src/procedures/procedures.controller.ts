import { ColumnIdSchema, CreateColumnSchema, type CreateColumnSchemaType, CreateProcedureSchema, ProcedureIdSchema, type CreateProcedureSchemaType, CreateStepSchema, type CreateStepSchemaType, StepIdSchema, UpdateStepSchema, type UpdateStepSchemaType, MoveStepSchema, type MoveStepSchemaType } from '@pass-dys/shared';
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
    findMyProcedures(@Req() req: {user : {userId: string}}){
        return this.proceduresService.findMyProcedures(req.user.userId)
    }

    /**
     * Returns one procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @returns the procedure with its columns, each holding its steps
     */
    @Get(':id')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyProcedure(@Req() req: {user : {userId : string}}, 
        @ZParam('id', ProcedureIdSchema,{
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string
        ){
            
        return this.proceduresService.findMyProcedureWithColumns(req.user.userId, id)
        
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
    createMyProcedure(@Req() req: {user : {userId: string}}, 
        @ZBody(CreateProcedureSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateProcedureSchemaType
        ){
        
        return this.proceduresService.createMyProcedure(req.user.userId, body) 
    }

    /**
     * Adds a column to a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param body - the column's name, validated by CreateColumnSchema
     * @returns the created column
     */
    @Post(':id/columns')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyColumn(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZBody(CreateColumnSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateColumnSchemaType
        ){
            return this.proceduresService.createMyColumn(req.user.userId, id, body)
        }

    /**
     * Adds a step at the bottom of a column of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param body - the step's title, column, description and due date, validated by CreateStepSchema
     * @returns the created step
     */
    @Post(':id/steps')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyStep(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZBody(CreateStepSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateStepSchemaType
        ){
            return this.proceduresService.createMyStep(req.user.userId, id, body)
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
    updateMyProcedure(@Req() req:{user : {userId: string}},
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
        return this.proceduresService.updateMyProcedure(req.user.userId, id, body)
    }

    /**
     * Renames a column of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param columnId - the column's uuid, read from the URL and validated by ColumnIdSchema
     * @param body - the new name, validated by CreateColumnSchema
     * @returns the updated column
     */
    @Patch(':id/columns/:columnId')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMyColumn(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZParam('columnId', ColumnIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            columnId: string,
        @ZBody(CreateColumnSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateColumnSchemaType
        ){
        return this.proceduresService.updateMyColumn(req.user.userId, id, columnId, body)
    }

    /**
     * Changes a step of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param body - the fields to change, validated by UpdateStepSchema
     * @returns the updated step
     */
    @Patch(':id/steps/:stepId')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMyStep(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZParam('stepId', StepIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            stepId: string,
        @ZBody(UpdateStepSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: UpdateStepSchemaType
        ){
        return this.proceduresService.updateMyStep(req.user.userId, id, stepId, body)
    }

    /**
     * Moves a step of a procedure of the person who sent a valid token to another place, in its column or another one.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param body - the target column and place, validated by MoveStepSchema
     * @returns the moved step
     */
    @Patch(':id/steps/:stepId/move')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    moveMyStep(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string,
        @ZParam('stepId', StepIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            stepId: string,
        @ZBody(MoveStepSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: MoveStepSchemaType
        ){
        return this.proceduresService.moveMyStep(req.user.userId, id, stepId, body)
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
    removeMyProcedure(@Req() req: {user: {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: { 
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string
    ){
        return this.proceduresService.removeMyProcedure(req.user.userId, id)
    }

    /**
     * Deletes a column of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param columnId - the column's uuid, read from the URL and validated by ColumnIdSchema
     */
    @Delete(':id/columns/:columnId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyColumn(@Req() req: {user: {userId: string}}, 
    @ZParam('id', ProcedureIdSchema, {
            validation: { 
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string, 
        @ZParam('columnId', ColumnIdSchema, {
            validation: { 
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        columnId : string
    ){
        return this.proceduresService.removeMyColumn(req.user.userId, id, columnId)
    }

    /**
     * Deletes a step of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     */
    @Delete(':id/steps/:stepId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyStep(@Req() req: {user: {userId: string}},
        @ZParam('id', ProcedureIdSchema, {
            validation: {
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        id: string,
        @ZParam('stepId', StepIdSchema, {
            validation: {
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        stepId: string
    ){
        return this.proceduresService.removeMyStep(req.user.userId, id, stepId)
    }




}
