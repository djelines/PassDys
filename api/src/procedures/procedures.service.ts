import type { CreateChecklistItemSchemaType, UpdateChecklistItemSchemaType, CreateColumnSchemaType, CreateProcedureSchemaType, CreateLabelSchemaType, CreateStepSchemaType, MoveStepSchemaType, UpdateProcedureSchemaType, UpdateStepSchemaType } from "@pass-dys/shared";
import { ProceduresRepository } from "./procedures.repository.js";
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";

/**
 * Columns created with every new procedure, from left to right; the steps in "Fait" count as done, even if the column is renamed.
 */
const DEFAULT_COLUMNS = [
    { name: "À faire", is_done: false },
    { name: "En cours", is_done: false },
    { name: "En attente d'une réponse", is_done: false },
    { name: "Fait", is_done: true },
]

@Injectable()
export class ProceduresService{
    constructor(private readonly proceduresRepository:ProceduresRepository){}

    /**
     * Returns the procedures of the logged-in person, then the ones shared with them, each with how many of its steps are done.
     * @param userId - the id read from the JWT by the guard
     * @returns the procedures with the person's permission, the owner's first name (null for their own) and their number of steps, done and total, empty if there are none
     */
    async findMyProcedures(userId: string){
        const ownProcedures = await this.proceduresRepository.findProceduresByOwner(userId)
        const sharedProcedures = await this.findProceduresSharedWithMe(userId)
        const procedures = [...ownProcedures.map((procedure) => ({...procedure, owner_name: null, permission: 'owner'})), ...sharedProcedures]
        const steps = await this.proceduresRepository.findStepsDoneByProcedures(procedures.map((procedure) => procedure.id))
        return procedures.map((procedure) => ({...procedure, steps: {
            done : steps.filter((row) => row.procedure_id === procedure.id && row.done).length,
            total : steps.filter((row) => row.procedure_id === procedure.id).length
        }}))
    }

    /**
     * Returns the procedures shared with the logged-in person; when a procedure has two permissions, the highest one wins.
     * @param userId - the id read from the JWT by the guard
     * @returns the procedures with their owner's first name and the person's permission, view or edit
     */
    async findProceduresSharedWithMe(userId: string){
        const sharedProcedures = await this.proceduresRepository.findProceduresSharedWith(userId)
        return sharedProcedures.map(({share_procedures, general_permission, procedure_permission, ...procedure}) => {
            const canEdit = procedure_permission === 'edit' || (share_procedures && general_permission === 'edit')
            return {...procedure, permission: canEdit ? 'edit' : 'view'}
        })
    }

    /**
     * Returns the steps with a due date in the procedures the logged-in person can view, their own and the ones shared with them, for the calendar.
     * @param userId - the id read from the JWT by the guard
     * @returns the steps with their procedure's id and name and whether they are done, the earliest first, empty if there are none
     */
    async findMyDeadlines(userId: string){
        const ownProcedures = await this.proceduresRepository.findProceduresByOwner(userId)
        const sharedProcedures = await this.findProceduresSharedWithMe(userId)
        const procedureIds = [...ownProcedures, ...sharedProcedures].map((procedure) => procedure.id)
        return await this.proceduresRepository.findDeadlinesByProcedures(procedureIds)
    }

    /**
     * Returns one procedure of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the procedure
     */
    async findMyProcedure(userId: string, procedureId: string){
        const procedure = await this.proceduresRepository.findProcedureByOwner(userId, procedureId)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable.")
        }
        return procedure
    }

    /**
     * Returns one procedure the logged-in person owns or that is shared with them; refused if they can only view it and want to edit it.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param neededPermission - what the person wants to do: view the procedure or edit its content
     * @returns the procedure with the person's permission and the owner's first name, null if it is their own
     */
    async findAllowedProcedure(userId: string, procedureId: string, neededPermission: 'view' | 'edit'){
        const ownProcedure = await this.proceduresRepository.findProcedureByOwner(userId, procedureId)
        if (ownProcedure){
            return {...ownProcedure, owner_name: null, permission: 'owner'}
        }
        const sharedProcedures = await this.findProceduresSharedWithMe(userId)
        const sharedProcedure = sharedProcedures.find((procedure) => procedure.id === procedureId)
        if (!sharedProcedure){
            throw new NotFoundException("Démarche introuvable.")
        }
        if (neededPermission === 'edit' && sharedProcedure.permission === 'view'){
            throw new ForbiddenException("Tu peux seulement voir cette démarche.")
        }
        return sharedProcedure
    }

    /**
     * Returns the people who can be responsible for a step: the procedure's owner, then the invited people who can edit it.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the id and the first name of each person, the owner first
     */
    async findMyProcedurePeople(userId: string, procedureId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        return await this.findPeopleByProcedure(procedureId)
    }

    /**
     * Returns the owner of a procedure, then the invited people who can edit it; it checks no permission, so findAllowedProcedure must be called before.
     * @param procedureId - the procedure's uuid, already checked by findAllowedProcedure
     * @returns the id and the first name of each person, the owner first
     */
    async findPeopleByProcedure(procedureId: string){
        const owner = await this.proceduresRepository.findOwnerByProcedure(procedureId)

        const editors = await this.proceduresRepository.findEditorsByProcedure(procedureId)

        return [owner, ...editors]
    }

    /**
     * Returns one procedure the logged-in person can view, with its board: each column holds its own steps, each step its labels and its checklist counter.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the procedure and its columns from left to right, each with its steps from top to bottom, the person responsible (null if there is none or if they can no longer edit), their labels and how many checklist items are checked out of the total
     */
    async findMyProcedureWithColumns(userId: string, procedureId: string){
        const procedure = await this.findAllowedProcedure(userId, procedureId, 'view')
        const columns = await this.proceduresRepository.findColumnsByProcedure(procedureId)
        const steps = await this.proceduresRepository.findStepsByProcedure(procedureId)
        const labels = await this.proceduresRepository.findLabelsByProcedure(procedureId)
        const items = await this.proceduresRepository.findChecklistByProcedure(procedureId)
        const people = await this.findPeopleByProcedure(procedureId)
        const cards = steps.map((step)=> ({...step, assignee: people.find((person) => person.id === step.assignee_id) ?? null, labels: labels.filter((row)=>row.step_id === step.id).map((row) => ({id: row.id, name: row.name, color: row.color})), 
        checklist : {
            done : items.filter((row) => row.step_id === step.id && row.done).length,
            total : items.filter((row) => row.step_id === step.id).length
    }
    }))
        const board = columns.map((column) => ({...column, steps : cards.filter((step) => step.column_id === column.id)}))
        return { ...procedure, columns: board }
    }

    /**
     * Returns the labels the logged-in person can use: the 4 default ones, then their own.
     * @param userId - the id read from the JWT by the guard
     * @returns the default labels and the person's labels
     */
    async findMyLabels(userId: string){
        return await this.proceduresRepository.findLabelsByUser(userId)
    }

    /**
     * Returns all the procedure templates, each with its steps, and each step with its labels and its checklist.
     * @returns the templates in alphabetical order, empty if there are none
     */
    async findTemplates(){
        const templates = await this.proceduresRepository.findTemplates()
        const steps = await this.proceduresRepository.findTemplateSteps()
        const labels = await this.proceduresRepository.findTemplateLabels()

        const stepsWithLabels = steps.map((step)=> ({...step, labels: labels.filter((row)=> row.template_step_id === step.id).map((row)=> ({id: row.id, name: row.name, color: row.color}))}))

        return templates.map((template) => ({...template, steps: stepsWithLabels.filter((step)=> step.template_id === template.id)}))
    }

    /**
     * Returns one step of a procedure the logged-in person can view, with its labels and its checklist.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @returns the step with the person responsible (null if there is none or if they can no longer edit), its labels and its checklist items in order
     */
    async findMyStep(userId: string, procedureId: string, stepId: string){
        await this.findAllowedProcedure(userId, procedureId, 'view')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")           
        }
        const labels = await this.proceduresRepository.findLabelsByStep(stepId)
        const checklist = await this.proceduresRepository.findChecklistByStep(stepId)
        const people = await this.findPeopleByProcedure(procedureId)
        const assignee = people.find((person) => person.id === step.assignee_id) ?? null
        return {...step, assignee, labels, checklist}
    }


    /**
     * Creates a procedure owned by the logged-in person, with a copy of a template's steps in the first column if one is chosen; refused if they already have one with the same name.
     * @param userId - the id read from the JWT by the guard
     * @param data - the procedure's name and its optional template and due date, already validated by CreateProcedureSchema
     * @returns the created procedure with its columns
     */
    async createMyProcedure(userId: string, data: CreateProcedureSchemaType){
        const sameName = await this.proceduresRepository.findProcedureByName(userId, data.name)
        if (sameName){
            throw new ConflictException("Tu as déjà une démarche avec ce nom.")
        }
        const templates = await this.findTemplates()
        const template = templates.find((row) => row.id === data.template_id)
        if (data.template_id && !template){
            throw new NotFoundException("Modèle introuvable.")
        }
        
        const procedure = await this.proceduresRepository.createProcedure(userId, data, template?.source_url)
        const columns = await this.proceduresRepository.createColumns(procedure.id, DEFAULT_COLUMNS)
        
        if (template){
            for (const templateStep of template.steps){
                const step = await this.proceduresRepository.createStep(procedure.id, {title: templateStep.title, description: templateStep.description ?? undefined, column_id: columns[0].id}, templateStep.position)
                for (const label of templateStep.labels){
                    await this.proceduresRepository.addLabel(step.id, label.id)
                }
                for (const [index, text] of templateStep.checklist.entries()){
                    await this.proceduresRepository.createChecklistItem(step.id, {text}, index)
                }
            }
        }
        return { ...procedure, columns }
    }

    /**
     * Adds a column at the right of a procedure's board, if the logged-in person can edit it.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the column's name, already validated by CreateColumnSchema
     * @returns the created column
     */
    async createMyColumn(userId: string, procedureId: string, data: CreateColumnSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const lastPosition = await this.proceduresRepository.findLastColumnPosition(procedureId)
        const column = await this.proceduresRepository.createColumn(procedureId, data.name, (lastPosition ?? -1) + 1 )
        await this.proceduresRepository.touchProcedure(procedureId)
        return column

    }

    /**
     * Adds a step at the bottom of a column of a procedure the logged-in person can edit.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the step's title, column, description and due date, already validated by CreateStepSchema
     * @returns the created step
     */
    async createMyStep(userId: string, procedureId: string, data: CreateStepSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const columns = await this.proceduresRepository.findColumnsByProcedure(procedureId)
        if (!columns.some((column) => column.id === data.column_id)){
            throw new NotFoundException("Colonne introuvable.")
        }
        const lastPosition = await this.proceduresRepository.findLastStepPosition(data.column_id)
        const step = await this.proceduresRepository.createStep(procedureId, data, (lastPosition ?? -1) + 1)
        await this.proceduresRepository.touchProcedure(procedureId)
        return step 
        
    }

    /**
     * Puts a label on a step of a procedure the logged-in person can edit; nothing changes if the step already has it.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param labelId - the label's uuid, already validated by LabelIdSchema
     */
    async addMyStepLabel(userId: string, procedureId: string, stepId: string, labelId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        const label = await this.proceduresRepository.findLabelByUser(userId, labelId)
        if (!label){
            throw new NotFoundException("Étiquette introuvable.")
        }
        await this.proceduresRepository.addLabel(stepId, labelId)
        await this.proceduresRepository.touchProcedure(procedureId)
    }

    /**
     * Creates a label for the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param data - the label's name and color, already validated by CreateLabelSchema
     * @returns the created label
     */
    async createMyLabel(userId: string, data: CreateLabelSchemaType){
        return await this.proceduresRepository.createLabel(userId, data)
    }

    /**
     * Adds an item at the end of the checklist of a step of a procedure the logged-in person can edit.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param data - the item's text, already validated by CreateChecklistItemSchema
     * @returns the created item, not checked
     */
    async createMyChecklistItem(userId: string, procedureId: string, stepId: string, data: CreateChecklistItemSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        const lastPosition = await this.proceduresRepository.findLastChecklistPosition(stepId)
        const item = await this.proceduresRepository.createChecklistItem(stepId, data, (lastPosition ?? -1) + 1)
        await this.proceduresRepository.touchProcedure(procedureId)
        return item
    }

    /**
     * Changes the name or the due date of a procedure of the logged-in person; refused if another of their procedures already has this name.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the fields to change, already validated by UpdateProcedureSchema
     * @returns the updated procedure
     */
    async updateMyProcedure(userId: string, procedureId: string, data: UpdateProcedureSchemaType){
        if (data.name){
            const sameName = await this.proceduresRepository.findProcedureByName(userId, data.name)
            if (sameName && sameName.id !== procedureId){
                throw new ConflictException("Tu as déjà une démarche avec ce nom.")
            }
        }
        const procedure = await this.proceduresRepository.updateProcedureByOwner(userId, procedureId, data)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable.")
        }
        return procedure
    }

    /**
     * Renames a column of a procedure the logged-in person can edit.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param columnId - the column's uuid, already validated by ColumnIdSchema
     * @param data - the new name, already validated by CreateColumnSchema
     * @returns the updated column
     */
    async updateMyColumn(userId: string, procedureId: string, columnId:string , data:CreateColumnSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const column = await this.proceduresRepository.updateColumn(procedureId, columnId, data.name)
        if (!column){
            throw new NotFoundException("Colonne introuvable.")
        }
        await this.proceduresRepository.touchProcedure(procedureId)
        return column
    }

    /**
     * Changes a step of a procedure the logged-in person can edit; the person responsible must be able to edit it too.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param data - the fields to change, already validated by UpdateStepSchema
     * @returns the updated step
     */
    async updateMyStep(userId: string, procedureId: string, stepId: string, data: UpdateStepSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        if (data.assignee_id){
            const people = await this.findMyProcedurePeople(userId, procedureId)
            if (!people.some((person) => person.id === data.assignee_id)){
                throw new NotFoundException("Cette personne ne peut pas être responsable.")
            }
        }
        const step = await this.proceduresRepository.updateStep(procedureId, stepId, data)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        await this.proceduresRepository.touchProcedure(procedureId)
        return step
    }

    /**
     * Moves a step of a procedure the logged-in person can edit to another place, in its column or another one, with no gap left.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param data - the target column and place, already validated by MoveStepSchema; a place past the end becomes the last one
     * @returns the moved step
     */
    async moveMyStep(userId: string, procedureId: string, stepId: string, data: MoveStepSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        const columns = await this.proceduresRepository.findColumnsByProcedure(procedureId)
        if (!columns.some((column) => column.id === data.column_id)){
            throw new NotFoundException("Colonne introuvable.")
        }
        const count = await this.proceduresRepository.countStepsInColumn(data.column_id)
        const lastPlace = step.column_id === data.column_id ? count - 1 : count
        const position = Math.min(data.position, lastPlace)
        await this.proceduresRepository.shiftStepsUp(step.column_id, step.position)
        await this.proceduresRepository.shiftStepsDown(data.column_id, position, stepId)
        const moved = await this.proceduresRepository.moveStep(stepId, data.column_id, position)
        await this.proceduresRepository.touchProcedure(procedureId)
        return moved 

    }

    /**
     * Checks or unchecks an item of the checklist of a step of a procedure the logged-in person can edit.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param itemId - the item's uuid, already validated by ChecklistItemIdSchema
     * @param data - whether the item is checked, already validated by UpdateChecklistItemSchema
     * @returns the updated item
     */
    async updateMyChecklistItem(userId: string, procedureId: string, stepId: string, itemId: string, data: UpdateChecklistItemSchemaType){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        const item = await this.proceduresRepository.updateChecklistItem(stepId, itemId, data.done)
        if (!item){
            throw new NotFoundException("Élément introuvable.")
        }
        await this.proceduresRepository.touchProcedure(procedureId)
        return item
    }

    /**
     * Deletes a procedure of the logged-in person, with its steps.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the deleted procedure's id
     */
    async removeMyProcedure(userId: string, procedureId: string){
        const procedure = await this.proceduresRepository.deleteProcedureByOwner(userId, procedureId)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable.")
        }
        return procedure
    }

    /**
     * Deletes a column of a procedure the logged-in person can edit, if it is empty and not the last one.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param columnId - the column's uuid, already validated by ColumnIdSchema
     */
    async removeMyColumn(userId: string, procedureId: string, columnId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const columns = await this.proceduresRepository.findColumnsByProcedure(procedureId)
        if (!columns.some((column) => column.id === columnId)){
            throw new NotFoundException("Colonne introuvable.")
        }
        if (columns.length === 1){
            throw new ConflictException("Garde au moins une colonne.")
        }
        if (await this.proceduresRepository.countStepsInColumn(columnId) > 0){
            throw new ConflictException("Vide la colonne avant de la supprimer.")
        }
        const column = await this.proceduresRepository.deleteColumn(procedureId, columnId)
        await this.proceduresRepository.touchProcedure(procedureId)
        return column
        
    }

    /**
     * Deletes a step of a procedure the logged-in person can edit, then moves up the steps below it in its column.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     */
    async removeMyStep(userId: string, procedureId: string, stepId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.deleteStep(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        await this.proceduresRepository.shiftStepsUp(step.column_id, step.position)
        await this.proceduresRepository.touchProcedure(procedureId)
    }

    /**
     * Takes a label off a step of a procedure the logged-in person can edit; nothing changes if the step does not have it.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param labelId - the label's uuid, already validated by LabelIdSchema
     */
    async removeMyStepLabel(userId: string, procedureId: string, stepId: string, labelId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        await this.proceduresRepository.removeLabel(stepId, labelId)
        await this.proceduresRepository.touchProcedure(procedureId)
    }

    /**
     * Deletes a label of the logged-in person and takes it off every step; a default label cannot be deleted.
     * @param userId - the id read from the JWT by the guard
     * @param labelId - the label's uuid, already validated by LabelIdSchema
     * @returns the deleted label's id
     */
    async removeMyLabel(userId: string, labelId: string){
        const label = await this.proceduresRepository.deleteLabel(userId, labelId)
        if (!label){
            throw new NotFoundException("Étiquette introuvable.")
        }
        return label
    }

    /**
     * Removes an item from the checklist of a step of a procedure the logged-in person can edit.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param stepId - the step's uuid, already validated by StepIdSchema
     * @param itemId - the item's uuid, already validated by ChecklistItemIdSchema
     */
    async removeMyChecklistItem(userId: string, procedureId: string, stepId: string, itemId: string){
        await this.findAllowedProcedure(userId, procedureId, 'edit')
        const step = await this.proceduresRepository.findStepByProcedure(procedureId, stepId)
        if (!step){
            throw new NotFoundException("Étape introuvable.")
        }
        const item = await this.proceduresRepository.deleteChecklistItem(stepId, itemId)
        if (!item){
            throw new NotFoundException("Élément introuvable.")
        }
        await this.proceduresRepository.touchProcedure(procedureId)
    }




    
}