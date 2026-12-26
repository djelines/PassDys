import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../db/schema/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { DB } from '../db/db.module.js';
import { board_columns, procedures, steps } from '../db/schema/index.js';
import { desc, eq, and, max, asc, count } from 'drizzle-orm';

const procedureColumns = {
  id: procedures.id,
  name: procedures.name,
  source_url: procedures.source_url,
  created_at: procedures.created_at,
  updated_at: procedures.updated_at,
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
     * Inserts a new procedure for a user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param name - the procedure's name, already validated by CreateProcedureSchema
     * @returns the created procedure
     */
    async createProcedure(ownerId: string, name: string){
        const [procedure] = await this.db.insert(procedures).values({owner_id: ownerId, name}).returning(procedureColumns)
        return procedure
    }

    /**
     * Inserts the columns of a procedure's board, in the given order.
     * @param procedureId - the procedure's uuid
     * @param names - the columns' names, from left to right
     * @returns the created columns
     */
    async createColumns(procedureId: string, names: string[]){
        const rows = names.map((name, index) => ({procedure_id: procedureId, name : name, position: index}))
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
     * Renames a procedure only if it belongs to the user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @param name - the new name, already validated by CreateProcedureSchema
     * @returns the updated procedure, or undefined if it does not exist or belongs to someone else
     */
    async updateProcedureByOwner(ownerId: string, procedureId: string, name: string){
        const [procedure] = await this.db.update(procedures).set({name}).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).returning(procedureColumns)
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
     * Counts the steps in a column.
     * @param columnId - the column's uuid
     * @returns the number of steps, 0 if the column is empty
     */
    async countStepsInColumn(columnId: string){
        const [row] = await this.db.select({ total: count() }).from(steps).where(eq(steps.column_id, columnId))
        return row.total
    }

    /**
     * Sets the procedure's last update date to now, so a change on its board moves it to the top of the list.
     * @param procedureId - the procedure's uuid
     */
    async touchProcedure(procedureId: string){
        await this.db.update(procedures).set({updated_at: new Date()}).where(eq(procedures.id, procedureId))
    }



    
    
}