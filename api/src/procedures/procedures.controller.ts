import { ColumnIdSchema, CreateColumnSchema, type CreateColumnSchemaType, CreateProcedureSchema, ProcedureIdSchema, type CreateProcedureSchemaType, UpdateProcedureSchema, type UpdateProcedureSchemaType, CreateStepSchema, type CreateStepSchemaType, StepIdSchema, UpdateStepSchema, type UpdateStepSchemaType, MoveStepSchema, type MoveStepSchemaType, CreateLabelSchema, type CreateLabelSchemaType, LabelIdSchema, CreateChecklistItemSchema, type CreateChecklistItemSchemaType, ChecklistItemIdSchema, UpdateChecklistItemSchema, type UpdateChecklistItemSchemaType } from '@pass-dys/shared';
import z from 'zod';
import { BadRequestException, Controller, Delete, Get, HttpCode, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ProceduresService } from './procedures.service.js';
import { ZBody, ZParam } from 'nest-zod/swagger';

@ApiTags('procedures')
@Controller('procedures')
export class ProceduresController{
    constructor(private readonly proceduresService:ProceduresService){}

    /**
     * Returns the procedures of the person who sent a valid token, then the ones shared with them.
     * @param req - the request, where the JWT guard put the user id
     * @returns the person's procedures, the most recently updated first, each with its number of steps, done and total
     */
    @Get()
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyProcedures(@Req() req: {user : {userId: string}}){
        return this.proceduresService.findMyProcedures(req.user.userId)
    }

    /**
     * Returns the labels the person who sent a valid token can use. Declared before GET :id, so "labels" is not read as a procedure id.
     * @param req - the request, where the JWT guard put the user id
     * @returns the 4 default labels, then the person's own labels
     */
    @Get('labels')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyLabels(@Req() req: {user : {userId: string}}){
        return this.proceduresService.findMyLabels(req.user.userId)
    }

    /**
     * Creates a label owned by the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the label's name and color, validated by CreateLabelSchema
     * @returns the created label
     */
    @Post('labels')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyLabel(@Req() req: {user : {userId: string}},
        @ZBody(CreateLabelSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        body: CreateLabelSchemaType
    ){
        return this.proceduresService.createMyLabel(req.user.userId, body)
    }

    /**
     * Deletes a label of the person who sent a valid token and takes it off every step; a default label cannot be deleted.
     * @param req - the request, where the JWT guard put the user id
     * @param labelId - the label's uuid, read from the URL and validated by LabelIdSchema
     */
    @Delete('labels/:labelId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyLabel(@Req() req: {user : {userId: string}},
        @ZParam('labelId', LabelIdSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        labelId: string
    ){
        return this.proceduresService.removeMyLabel(req.user.userId, labelId)
    }

    /**
     * Returns the procedure templates, the same for everyone with a valid token. Declared before GET :id, so "templates" is not read as a procedure id.
     * @returns the templates in alphabetical order, each with its steps, their labels and their checklist
     */
    @Get('templates')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findTemplates(){
        return this.proceduresService.findTemplates()
    }

    /**
     * Returns the steps with a due date in the procedures the person who sent a valid token can view. Declared before GET :id, so "deadlines" is not read as a procedure id.
     * @param req - the request, where the JWT guard put the user id
     * @returns the steps with their procedure's id and name and whether they are done, the earliest first
     */
    @Get('deadlines')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyDeadlines(@Req() req: {user : {userId: string}}){
        return this.proceduresService.findMyDeadlines(req.user.userId)
    }

    /**
     * Returns one procedure the person who sent a valid token can view.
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
     * Returns the people who can be responsible for a step of a procedure the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @returns the id and the first name of each person, the owner first
     */
    @Get(':id/people')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyProcedurePeople(@Req() req: {user : {userId : string}}, 
        @ZParam('id', ProcedureIdSchema,{
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            id: string
        ){
        return this.proceduresService.findMyProcedurePeople(req.user.userId, id)
    }

    /**
     * Returns one step of a procedure the person who sent a valid token can view, with its labels and its checklist.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @returns the step with its labels and its checklist items in order
     */
    @Get(':id/steps/:stepId')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    findMyStep(@Req() req: {user: {userId: string}},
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
            stepId: string
        ){
            return this.proceduresService.findMyStep(req.user.userId, id , stepId)
        }
    

    /**
     * Creates a procedure owned by the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the procedure's name and its optional template and due date, validated by CreateProcedureSchema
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
     * Adds a column to a procedure the person who sent a valid token can edit.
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
     * Adds a step at the bottom of a column of a procedure the person who sent a valid token can edit.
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
     * Adds an item at the end of the checklist of a step of a procedure the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param body - the item's text, validated by CreateChecklistItemSchema
     * @returns the created item, not checked
     */
    @Post(':id/steps/:stepId/checklist')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    createMyChecklistItem(@Req() req: {user: {userId: string}},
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
        @ZBody(CreateChecklistItemSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: CreateChecklistItemSchemaType
        ){
            return this.proceduresService.createMyChecklistItem(req.user.userId, id, stepId, body)
        }



    /**
     * Changes the name or the due date of a procedure of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param body - the fields to change, validated by UpdateProcedureSchema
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
        @ZBody(UpdateProcedureSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: UpdateProcedureSchemaType
        ){
        return this.proceduresService.updateMyProcedure(req.user.userId, id, body)
    }

    /**
     * Renames a column of a procedure the person who sent a valid token can edit.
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
     * Changes a step of a procedure the person who sent a valid token can edit.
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
     * Moves a step of a procedure the person who sent a valid token can edit to another place, in its column or another one.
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
     * Checks or unchecks an item of the checklist of a step of a procedure the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param itemId - the item's uuid, read from the URL and validated by ChecklistItemIdSchema
     * @param body - whether the item is checked, validated by UpdateChecklistItemSchema
     * @returns the updated item
     */
    @Patch(':id/steps/:stepId/checklist/:itemId')
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    updateMyChecklistItem(@Req() req: {user: {userId: string}},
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
        @ZParam('itemId', ChecklistItemIdSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            itemId: string,
        @ZBody(UpdateChecklistItemSchema, {
                validation: {
                    exceptionFactory: (error) =>
                        new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
                },
            })
            body: UpdateChecklistItemSchemaType
        ){
            return this.proceduresService.updateMyChecklistItem(req.user.userId, id, stepId, itemId, body)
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
     * Deletes a column of a procedure the person who sent a valid token can edit.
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
     * Deletes a step of a procedure the person who sent a valid token can edit.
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

    /**
     * Puts a label on a step of a procedure the person who sent a valid token can edit; nothing changes if the step already has it.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param labelId - the label's uuid, read from the URL and validated by LabelIdSchema
     */
    @Put(':id/steps/:stepId/labels/:labelId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    addMyStepLabel(@Req() req: {user: {userId: string}},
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
        stepId: string,
        @ZParam('labelId', LabelIdSchema, {
            validation: {
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        labelId: string
    ){
        return this.proceduresService.addMyStepLabel(req.user.userId, id, stepId, labelId)
    }

    /**
     * Takes a label off a step of a procedure the person who sent a valid token can edit; nothing changes if the step does not have it.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param labelId - the label's uuid, read from the URL and validated by LabelIdSchema
     */
    @Delete(':id/steps/:stepId/labels/:labelId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyStepLabel(@Req() req: {user: {userId: string}},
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
        stepId: string,
        @ZParam('labelId', LabelIdSchema, {
            validation: {
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        labelId: string
    ){
        return this.proceduresService.removeMyStepLabel(req.user.userId, id, stepId, labelId)
    }

    /**
     * Removes an item from the checklist of a step of a procedure the person who sent a valid token can edit.
     * @param req - the request, where the JWT guard put the user id
     * @param id - the procedure's uuid, read from the URL and validated by ProcedureIdSchema
     * @param stepId - the step's uuid, read from the URL and validated by StepIdSchema
     * @param itemId - the item's uuid, read from the URL and validated by ChecklistItemIdSchema
     */
    @Delete(':id/steps/:stepId/checklist/:itemId')
    @HttpCode(204)
    @UseGuards(AuthGuard('jwt'))
    @ApiBearerAuth()
    removeMyChecklistItem(@Req() req: {user: {userId: string}},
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
        stepId: string,
        @ZParam('itemId', ChecklistItemIdSchema, {
            validation: {
                exceptionFactory: (error)=>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error) }),
            },
        })
        itemId: string
    ){
        return this.proceduresService.removeMyChecklistItem(req.user.userId, id, stepId, itemId)
    }




}
