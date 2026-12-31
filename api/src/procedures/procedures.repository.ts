import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../db/schema/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { DB } from '../db/db.module.js';
import { board_columns, procedures, steps, step_labels, labels, checklist_items, procedure_templates, template_steps, template_step_labels, procedure_members, space_shares, users } from '../db/schema/index.js';
import { desc, eq, and, max, asc, count, sql, gt, gte, ne, or, isNull, isNotNull, inArray } from 'drizzle-orm';
import type { CreateChecklistItemSchemaType, CreateLabelSchemaType, CreateProcedureSchemaType, CreateStepSchemaType, UpdateProcedureSchemaType, UpdateStepSchemaType } from '@pass-dys/shared';

const procedureColumns = {
  id: procedures.id,
  name: procedures.name,
  source_url: procedures.source_url,
  due_date: procedures.due_date,
  created_at: procedures.created_at,
  updated_at: procedures.updated_at,
};

const stepColumns = {
  id: steps.id,
  column_id: steps.column_id,
  position: steps.position,
  title: steps.title,
  description: steps.description,
  due_date: steps.due_date,
  assignee_id: steps.assignee_id,
  created_at: steps.created_at,
  updated_at: steps.updated_at,
};

const labelColumns = {
  id: labels.id,
  name: labels.name,
  color: labels.color,
};

const checklistColumns = {
  id: checklist_items.id,
  text: checklist_items.text,
  done: checklist_items.done,
  position: checklist_items.position,
};


@Injectable()
export class ProceduresRepository{
    constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>){}

    /**
     * Returns all the procedures of a user, the most recently updated first.
     * @param ownerId - the user's uuid, read from the JWT
     * @returns the user's procedures, empty if they have none
     */
    async findProceduresByOwner(ownerId: string){
        return await this.db.select(procedureColumns).from(procedures).where(eq(procedures.owner_id, ownerId)).orderBy(desc(procedures.updated_at))
    }

    /**
     * Returns the procedures other people share with a user, one by one or all at once, only if the invitation is accepted.
     * @param inviteeId - the user's uuid, read from the JWT
     * @returns the procedures with their owner's first name, the general permission and the one given on this procedure, the most recently updated first
     */
    async findProceduresSharedWith(inviteeId: string){
        return await this.db.select({...procedureColumns, owner_name: users.first_name, share_procedures: space_shares.share_procedures, general_permission: space_shares.permission, procedure_permission: procedure_members.permission})
            .from(procedures)
            .innerJoin(space_shares, eq(space_shares.owner_id, procedures.owner_id))
            .innerJoin(users, eq(users.id, procedures.owner_id))
            .leftJoin(procedure_members, and(eq(procedure_members.procedure_id, procedures.id), eq(procedure_members.share_id, space_shares.id)))
            .where(and(eq(space_shares.invitee_id, inviteeId), isNotNull(space_shares.accepted_at), or(eq(space_shares.share_procedures, true), isNotNull(procedure_members.permission))))
            .orderBy(desc(procedures.updated_at))
    }

    /**
     * Returns the owner of a procedure.
     * @param procedureId - the procedure's uuid, already checked by the service
     * @returns the owner's id and first name
     */
    async findOwnerByProcedure(procedureId: string){
        const [owner] = await this.db.select({id: users.id, first_name : users.first_name}).from(procedures).innerJoin(users, eq(procedures.owner_id, users.id)).where(eq(procedures.id, procedureId))
        return owner
    }

    /**
     * Returns the invited people who can edit a procedure, through this procedure or through all of them; an invitation not accepted yet has no account, so it does not appear.
     * @param procedureId - the procedure's uuid, already checked by the service
     * @returns the id and the first name of each person, in alphabetical order, empty if there are none
     */
    async findEditorsByProcedure(procedureId: string){
        return await this.db.select({id: users.id, first_name : users.first_name})
            .from(procedures)
            .innerJoin(space_shares, eq(space_shares.owner_id, procedures.owner_id))
            .innerJoin(users, eq(users.id, space_shares.invitee_id))
            .leftJoin(procedure_members, and(eq(procedure_members.procedure_id, procedures.id), eq(procedure_members.share_id, space_shares.id)))
            .where(and(eq(procedures.id, procedureId), or(eq(procedure_members.permission, 'edit'), and(eq(space_shares.share_procedures, true), eq(space_shares.permission, 'edit')))))
            .orderBy(asc(users.first_name))
    }

    /**
     * Returns whether each step of the given procedures is in a done column, to count them per procedure.
     * @param procedureIds - the uuids of the procedures, already checked by the service
     * @returns one row per step, with its procedure and whether it is done; procedures without steps do not appear
     */
    async findStepsDoneByProcedures(procedureIds: string[]){
        return await this.db.select({procedure_id: steps.procedure_id, done: board_columns.is_done}).from(steps).innerJoin(board_columns, eq(board_columns.id, steps.column_id)).where(inArray(steps.procedure_id, procedureIds))
    }

    /**
     * Returns the steps of the given procedures that have a due date, the earliest first.
     * @param procedureIds - the uuids of the procedures, already checked by the service
     * @returns the steps with their procedure's id and name and whether they are done; steps without a due date do not appear
     */
    async findDeadlinesByProcedures(procedureIds: string[]){
        return await this.db.select({id: steps.id, title: steps.title, due_date: steps.due_date, done: board_columns.is_done, procedure_id: procedures.id, procedure_name: procedures.name})
            .from(steps)
            .innerJoin(board_columns, eq(board_columns.id, steps.column_id))
            .innerJoin(procedures, eq(procedures.id, steps.procedure_id))
            .where(and(inArray(steps.procedure_id, procedureIds), isNotNull(steps.due_date)))
            .orderBy(asc(steps.due_date))
    }

    /**
     * Returns one procedure only if it belongs to the user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @returns the procedure, or undefined if it does not exist or belongs to someone else
     */
    async findProcedureByOwner(ownerId: string, procedureId: string){
        const [procedure] = await this.db.select(procedureColumns).from(procedures).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).limit(1)
        return procedure
    }

    /**
     * Returns the highest column position on a procedure's board.
     * @param procedureId - the procedure's uuid
     * @returns the highest position, or null if the board has no columns
     */
    async findLastColumnPosition(procedureId: string){
        const [max_position] = await this.db.select({ last: max(board_columns.position) }).from(board_columns).where(eq(board_columns.procedure_id, procedureId))
        return max_position.last
    }

    /**
     * Returns the columns of a procedure's board, from left to right.
     * @param procedureId - the procedure's uuid
     * @returns the columns sorted by position, empty if the board has none
     */
    async findColumnsByProcedure(procedureId: string){
        return await this.db.select({id:board_columns.id, name: board_columns.name, position: board_columns.position }).from(board_columns).where(eq(board_columns.procedure_id, procedureId)).orderBy(asc(board_columns.position))
    }

    /**
     * Returns all the steps of a procedure, every column included, from top to bottom.
     * @param procedureId - the procedure's uuid
     * @returns the steps sorted by position, empty if the procedure has none
     */
    async findStepsByProcedure(procedureId: string){
        return await this.db.select(stepColumns).from(steps).where(eq(steps.procedure_id, procedureId)).orderBy(asc(steps.position))
    }

    /**
     * Returns a step only if it belongs to the given procedure.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param stepId - the step's uuid, read from the URL
     * @returns the step, or undefined if it does not exist or belongs to another procedure
     */
    async findStepByProcedure(procedureId: string, stepId: string){
        const [step] = await this.db.select(stepColumns).from(steps).where(and(eq(steps.id, stepId), eq(steps.procedure_id, procedureId)))
        return step 
    }

    /**
     * Returns the labels of every step of a procedure.
     * @param procedureId - the procedure's uuid
     * @returns one row per label, with the step it is on; steps without labels do not appear
     */
    async findLabelsByProcedure(procedureId: string){
        return await this.db.select({step_id: step_labels.step_id, ...labelColumns}).from(step_labels).innerJoin(labels, eq(labels.id, step_labels.label_id)).innerJoin(steps, eq(steps.id, step_labels.step_id)).where(eq(steps.procedure_id, procedureId)).orderBy(asc(labels.created_at), asc(labels.name))
    }

    /**
     * Returns whether each checklist item of every step of a procedure is checked, to count them per step.
     * @param procedureId - the procedure's uuid
     * @returns one row per item, with its step and whether it is checked; steps without a checklist do not appear
     */
    async findChecklistByProcedure(procedureId: string){
        return await this.db.select({step_id : checklist_items.step_id, done : checklist_items.done}).from(checklist_items).innerJoin(steps, eq(steps.id, checklist_items.step_id)).where(eq(steps.procedure_id, procedureId))

    }

    /**
     * Returns the checklist of a step, in the order the items were added.
     * @param stepId - the step's uuid, already checked by the service
     * @returns the step's items, with their text and whether they are checked
     */
    async findChecklistByStep(stepId: string){
        return await this.db.select(checklistColumns).from(checklist_items).where(eq(checklist_items.step_id, stepId)).orderBy(asc(checklist_items.position))
    }

    /**
     * Returns the labels on a step, in the same order as on the board.
     * @param stepId - the step's uuid, already checked by the service
     * @returns the step's labels, with their name and color
     */
    async findLabelsByStep(stepId: string){
        return await this.db.select(labelColumns).from(step_labels).innerJoin(labels, eq(labels.id, step_labels.label_id)).where(eq(step_labels.step_id, stepId)).orderBy(asc(labels.created_at), asc(labels.name))
    }

    /**
     * Returns a procedure of a user that has this name, whatever its upper or lower case.
     * @param ownerId - the user's uuid, read from the JWT
     * @param name - the name to look for, already validated by CreateProcedureSchema
     * @returns the procedure's id, or undefined if the user has no procedure with this name
     */
    async findProcedureByName(ownerId: string, name: string){
        const [procedure] = await this.db.select({id: procedures.id}).from(procedures).where(and(eq(procedures.owner_id, ownerId), sql`lower(${procedures.name}) = lower(${name})`)).limit(1)
        return procedure
    }

    /**
     * Counts the steps in a column.
     * @param columnId - the column's uuid
     * @returns the number of steps, 0 if the column is empty
     */
    async countStepsInColumn(columnId: string){
        const [row] = await this.db.select({ total: count() }).from(steps).where(eq(steps.column_id, columnId))
        return row.total
    }

    /**
     * Returns the highest step position in a column.
     * @param columnId - the column's uuid
     * @returns the highest position, or null if the column has no steps
     */
    async findLastStepPosition(columnId : string){
        const [row] = await this.db.select({last : max(steps.position)}).from(steps).where(eq(steps.column_id, columnId))
        return row.last
    }

    /**
     * Returns the labels a user can use: the 4 default ones, then their own, oldest first, then by name.
     * @param userId - the user's uuid, read from the JWT
     * @returns the default labels and the user's labels
     */
    async findLabelsByUser(userId: string){
        return await this.db.select(labelColumns).from(labels).where(or(isNull(labels.user_id), eq(labels.user_id, userId))).orderBy(asc(labels.created_at), asc(labels.name))
    }

    /**
     * Returns one label if the user can use it: a default label or one of their own.
     * @param userId - the user's uuid, read from the JWT
     * @param labelId - the label's uuid
     * @returns the label, or undefined if it does not exist or belongs to another user
     */
    async findLabelByUser(userId: string, labelId: string){
        const [label] = await this.db.select(labelColumns).from(labels).where(and(eq(labels.id, labelId), or(isNull(labels.user_id), eq(labels.user_id, userId))))
        return label
    }

    /**
     * Returns all the procedure templates, in alphabetical order.
     * @returns the templates, shared by every user
     */
    async findTemplates(){
        return await this.db.select({id : procedure_templates.id, name : procedure_templates.name, description : procedure_templates.description,  source_url : procedure_templates.source_url}).from(procedure_templates).orderBy(asc(procedure_templates.name))
    }

    /**
     * Returns the steps of every template, in the order of the procedure.
     * @returns the steps sorted by position, each with its checklist texts
     */
    async findTemplateSteps(){
        return await this.db.select({id : template_steps.id, template_id : template_steps.template_id, title : template_steps.title, description : template_steps.description, checklist: template_steps.checklist, position : template_steps.position}).from(template_steps).orderBy(asc(template_steps.position))
    }

    /**
     * Returns the labels of every template step.
     * @returns one row per label, with the template step it is on; steps without labels do not appear
     */
    async findTemplateLabels(){
        return await this.db.select({template_step_id : template_step_labels.template_step_id, ...labelColumns}).from(template_step_labels).innerJoin(labels, eq(labels.id, template_step_labels.label_id)).orderBy(asc(labels.created_at), asc(labels.name))
    }

    /**
     * Returns the last position in the checklist of a step.
     * @param stepId - the step's uuid, already checked by the service
     * @returns the highest position, or null if the checklist is empty
     */
    async findLastChecklistPosition(stepId: string){
        const [row] = await this.db.select({last : max(checklist_items.position)}).from(checklist_items).where(eq(checklist_items.step_id, stepId))
        return row.last
    }

    /**
     * Inserts a new procedure for a user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param data - the procedure's name and its optional template and due date, already validated by CreateProcedureSchema
     * @param sourceUrl - the official page of the template, if there is one
     * @returns the created procedure
     */
    async createProcedure(ownerId: string, data: CreateProcedureSchemaType, sourceUrl?: string){
        const [procedure] = await this.db.insert(procedures).values({...data, owner_id: ownerId, source_url: sourceUrl}).returning(procedureColumns)
        return procedure
    }

    /**
     * Inserts the columns of a procedure's board, in the given order.
     * @param procedureId - the procedure's uuid
     * @param columnsToCreate - the columns' names and whether their steps are done, from left to right
     * @returns the created columns
     */
    async createColumns(procedureId: string, columnsToCreate: {name: string, is_done: boolean}[]){
        const rows = columnsToCreate.map((column, index) => ({...column, procedure_id: procedureId, position: index}))
        const columns = await this.db.insert(board_columns).values(rows).returning({id: board_columns.id, name: board_columns.name, position: board_columns.position})
        return columns
    }

    /**
     * Inserts one column on a procedure's board, at the given position.
     * @param procedureId - the procedure's uuid
     * @param name - the column's name, already validated by CreateColumnSchema
     * @param position - the column's place on the board, from left to right
     * @returns the created column
     */
    async createColumn(procedureId: string, name: string, position: number){
        const [column] = await this.db.insert(board_columns).values({procedure_id: procedureId, name: name, position: position}).returning({id: board_columns.id, name: board_columns.name, position: board_columns.position})
        return column
    }

    /**
     * Inserts a step at the given position of a column.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param data - the step's title, column, description and due date, already validated by CreateStepSchema
     * @param position - the step's place in its column, from top to bottom
     * @returns the created step
     */
    async createStep(procedureId: string, data: CreateStepSchemaType, position: number){
        const [step] = await this.db.insert(steps).values({...data, procedure_id : procedureId, position}).returning(stepColumns)
        return step
    }

    /**
     * Puts a label on a step; does nothing if the step already has it.
     * @param stepId - the step's uuid, already checked by the service
     * @param labelId - the label's uuid, already checked by the service
     */
    async addLabel(stepId: string, labelId: string){
        await this.db.insert(step_labels).values({step_id: stepId, label_id: labelId}).onConflictDoNothing()
    }

    /**
     * Inserts a new label for a user.
     * @param userId - the user's uuid, read from the JWT
     * @param data - the label's name and color, already validated by CreateLabelSchema
     * @returns the created label
     */
    async createLabel(userId: string, data: CreateLabelSchemaType){
        const [label] = await this.db.insert(labels).values({...data, user_id: userId}).returning(labelColumns)
        return label
    }

    /**
     * Inserts a new item in the checklist of a step, not checked.
     * @param stepId - the step's uuid, already checked by the service
     * @param data - the item's text, already validated by CreateChecklistItemSchema
     * @param position - the item's place in the checklist, from 0 at the top
     * @returns the created item
     */
    async createChecklistItem(stepId: string, data: CreateChecklistItemSchemaType, position: number){
        const [item] = await this.db.insert(checklist_items).values({...data, step_id : stepId, position}).returning(checklistColumns)
        return item
    }

    /**
     * Changes the name or the due date of a procedure only if it belongs to the user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @param data - the fields to change, already validated by UpdateProcedureSchema
     * @returns the updated procedure, or undefined if it does not exist or belongs to someone else
     */
    async updateProcedureByOwner(ownerId: string, procedureId: string, data: UpdateProcedureSchemaType){
        const [procedure] = await this.db.update(procedures).set(data).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).returning(procedureColumns)
        return procedure
    }

    /**
     * Renames a column only if it belongs to the given procedure.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param columnId - the column's uuid, read from the URL
     * @param name - the new name, already validated by CreateColumnSchema
     * @returns the updated column, or undefined if it does not exist or belongs to another procedure
     */
    async updateColumn(procedureId: string, columnId: string, name: string){
        const [column] = await this.db.update(board_columns).set({name}).where(and(eq(board_columns.id, columnId), eq(board_columns.procedure_id, procedureId))).returning({id: board_columns.id, name: board_columns.name, position: board_columns.position})
        return column

    }

    /**
     * Changes a step only if it belongs to the given procedure.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param stepId - the step's uuid, read from the URL
     * @param data - the fields to change, already validated by UpdateStepSchema; null clears a field
     * @returns the updated step, or undefined if it does not exist or belongs to another procedure
     */
    async updateStep(procedureId: string, stepId: string, data: UpdateStepSchemaType){
        const [step] = await this.db.update(steps).set(data).where(and(eq(steps.id, stepId), eq(steps.procedure_id, procedureId))).returning(stepColumns)
        return step
    }

    /**
     * Puts a step in its new column, at its new place.
     * @param stepId - the step's uuid, already checked by the service
     * @param columnId - the target column's uuid, already checked by the service
     * @param position - the step's new place in the column
     * @returns the moved step
     */
    async moveStep(stepId: string, columnId: string, position: number){
        const [step] = await this.db.update(steps).set({ column_id: columnId, position }).where(eq(steps.id, stepId)).returning(stepColumns)
        return step
    }

    /**
     * Checks or unchecks an item of the checklist of a step.
     * @param stepId - the step's uuid, already checked by the service
     * @param itemId - the item's uuid
     * @param done - true to check the item, false to uncheck it
     * @returns the updated item, or undefined if it does not exist or belongs to another step
     */
    async updateChecklistItem(stepId: string, itemId: string, done: boolean){
        const [item] = await this.db.update(checklist_items).set({done}).where(and(eq(checklist_items.id, itemId), eq(checklist_items.step_id, stepId))).returning(checklistColumns)
        return item
    }

    /**
     * Deletes a procedure only if it belongs to the user; its steps are deleted with it.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @returns the deleted procedure's id, or undefined if it does not exist or belongs to someone else
     */
    async deleteProcedureByOwner(ownerId: string, procedureId: string){
        const [procedure] = await this.db.delete(procedures).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).returning({id: procedures.id})
        return procedure    
    }

    /**
     * Deletes a column only if it belongs to the given procedure.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param columnId - the column's uuid, read from the URL
     * @returns the deleted column's id, or undefined if it does not exist or belongs to another procedure
     */
    async deleteColumn(procedureId: string, columnId: string){
        const [column] = await this.db.delete(board_columns).where(and(eq(board_columns.id, columnId), eq(board_columns.procedure_id, procedureId))).returning({id: board_columns.id}) 
        return column
    }

    /**
     * Deletes a step only if it belongs to the given procedure.
     * @param procedureId - the procedure's uuid, read from the URL
     * @param stepId - the step's uuid, read from the URL
     * @returns the deleted step's column and position, or undefined if it does not exist or belongs to another procedure
     */
    async deleteStep(procedureId: string, stepId: string){
        const [step] = await this.db.delete(steps).where(and(eq(steps.id, stepId), eq(steps.procedure_id, procedureId))).returning({column_id: steps.column_id, position : steps.position})
        return step  
    }

    /**
     * Takes a label off a step; does nothing if the step does not have it.
     * @param stepId - the step's uuid, already checked by the service
     * @param labelId - the label's uuid, already checked by the service
     */
    async removeLabel(stepId: string, labelId: string){
        await this.db.delete(step_labels).where(and(eq(step_labels.step_id, stepId), eq(step_labels.label_id, labelId)))
    }

    /**
     * Deletes a label of a user; the database takes it off every step that had it. A default label is never deleted, since it has no user_id.
     * @param userId - the user's uuid, read from the JWT
     * @param labelId - the label's uuid
     * @returns the deleted label's id, or undefined if it does not exist, is a default label or belongs to another user
     */
    async deleteLabel(userId: string, labelId: string){
        const [label] = await this.db.delete(labels).where(and(eq(labels.id, labelId), eq(labels.user_id, userId))).returning({id: labels.id})
        return label
    }

    /**
     * Deletes an item of the checklist of a step.
     * @param stepId - the step's uuid, already checked by the service
     * @param itemId - the item's uuid
     * @returns the deleted item's id, or undefined if it does not exist or belongs to another step
     */
    async deleteChecklistItem(stepId: string, itemId: string){
        const [item] = await this.db.delete(checklist_items).where(and(eq(checklist_items.id, itemId), eq(checklist_items.step_id, stepId))).returning({id: checklist_items.id})
        return item
    }


    /**
     * Sets the procedure's last update date to now, so a change on its board moves it to the top of the list.
     * @param procedureId - the procedure's uuid
     */
    async touchProcedure(procedureId: string){
        await this.db.update(procedures).set({updated_at: new Date()}).where(eq(procedures.id, procedureId))
    }

    /**
     * Moves up by one every step of a column placed below the given position, so positions have no gap.
     * @param columnId - the column's uuid
     * @param position - the position that was freed
     */
    async shiftStepsUp(columnId: string, position: number){
        await this.db.update(steps).set({position: sql`${steps.position} - 1` }).where(and(eq(steps.column_id, columnId), gt(steps.position, position)))
    }

    /**
     * Moves down by one every step of a column from the given position, except the step being moved, to make room for it.
     * @param columnId - the target column's uuid
     * @param position - the place to free
     * @param stepId - the uuid of the step being moved, left untouched
     */
    async shiftStepsDown(columnId: string, position: number, stepId: string){
        await this.db.update(steps).set({position: sql`${steps.position} + 1` }).where(and(eq(steps.column_id, columnId), gte(steps.position, position), ne(steps.id, stepId)))
    }




    
    
}