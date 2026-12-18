import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../db/schema/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { DB } from '../db/db.module.js';
import { procedures } from '../db/schema/index.js';
import { desc, eq, and } from 'drizzle-orm';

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
    async findByOwner(ownerId: string){
        return await this.db.select(procedureColumns).from(procedures).where(eq(procedures.owner_id, ownerId)).orderBy(desc(procedures.updated_at))
    }

    /**
     * Returns one procedure only if it belongs to the user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @returns the procedure, or undefined if it does not exist or belongs to someone else
     */
    async findOneByOwner(ownerId: string, procedureId: string){
        const [procedure] = await this.db.select(procedureColumns).from(procedures).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).limit(1)
        return procedure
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
     * Renames a procedure only if it belongs to the user.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @param name - the new name, already validated by CreateProcedureSchema
     * @returns the updated procedure, or undefined if it does not exist or belongs to someone else
     */
    async updateByOwner(ownerId: string, procedureId: string, name: string){
        const [procedure] = await this.db.update(procedures).set({name}).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).returning(procedureColumns)
        return procedure
    }

    /**
     * Deletes a procedure only if it belongs to the user; its steps are deleted with it.
     * @param ownerId - the user's uuid, read from the JWT
     * @param procedureId - the procedure's uuid, read from the URL
     * @returns the deleted procedure's id, or undefined if it does not exist or belongs to someone else
     */
    async deleteByOwner(ownerId: string, procedureId: string){
        const [procedure] = await this.db.delete(procedures).where(and(eq(procedures.id, procedureId), eq(procedures.owner_id, ownerId))).returning({id: procedures.id})
        return procedure    
    }

    
    
}