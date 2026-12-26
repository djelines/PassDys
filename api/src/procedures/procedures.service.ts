import type { CreateColumnSchemaType, CreateProcedureSchemaType } from "@pass-dys/shared";
import { ProceduresRepository } from "./procedures.repository.js";
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";

/**
 * Columns created with every new procedure, from left to right.
 */
const DEFAULT_COLUMNS = ["À faire", "En cours", "En attente d'une réponse", "Fait"]

@Injectable()
export class ProceduresService{
    constructor(private readonly proceduresRepository:ProceduresRepository){}

    /**
     * Returns the procedures of the logged-in person, the most recently updated first.
     * @param userId - the id read from the JWT by the guard
     * @returns the person's procedures, empty if they have none
     */
    async findMyProcedures(userId: string){
        return await this.proceduresRepository.findProceduresByOwner(userId)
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
     * Returns one procedure of the logged-in person with its board's columns.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the procedure and its columns, from left to right
     */
    async findMyProcedureWithColumns(userId: string, procedureId: string){
        const procedure = await this.findMyProcedure(userId, procedureId)
        const columns = await this.proceduresRepository.findColumnsByProcedure(procedureId)
        return { ...procedure, columns }
    }
    
    /**
     * Creates a procedure owned by the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param data - the procedure's name, already validated by CreateProcedureSchema
     * @returns the created procedure with its columns
     */
    async createMyProcedure(userId: string, data: CreateProcedureSchemaType){
        const procedure = await this.proceduresRepository.createProcedure(userId, data.name)
        const columns = await this.proceduresRepository.createColumns(procedure.id, DEFAULT_COLUMNS)
        return { ...procedure, columns }
    }

    /**
     * Adds a column at the right of a procedure's board, if the procedure belongs to the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the column's name, already validated by CreateColumnSchema
     * @returns the created column
     */
    async createMyColumn(userId: string, procedureId: string, data: CreateColumnSchemaType){
        await this.findMyProcedure(userId, procedureId)
        const lastPosition = await this.proceduresRepository.findLastColumnPosition(procedureId)
        const column = await this.proceduresRepository.createColumn(procedureId, data.name, (lastPosition ?? -1) + 1 )
        await this.proceduresRepository.touchProcedure(procedureId)
        return column

    }
    

    /**
     * Renames a procedure of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the new name, already validated by CreateProcedureSchema
     * @returns the updated procedure
     */
    async updateMyProcedure(userId: string, procedureId: string, data: CreateProcedureSchemaType){
        const procedure = await this.proceduresRepository.updateProcedureByOwner(userId, procedureId, data.name)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable.")
        }
        return procedure
    }

    /**
     * Renames a column of a procedure of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param columnId - the column's uuid, already validated by ColumnIdSchema
     * @param data - the new name, already validated by CreateColumnSchema
     * @returns the updated column
     */
    async updateMyColumn(userId: string, procedureId: string, columnId:string , data:CreateColumnSchemaType){
        await this.findMyProcedure(userId, procedureId)
        const column = await this.proceduresRepository.updateColumn(procedureId, columnId, data.name)
        if (!column){
            throw new NotFoundException("Colonne introuvable.")
        }
        await this.proceduresRepository.touchProcedure(procedureId)
        return column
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
     * Deletes a column of a procedure of the logged-in person, if it is empty and not the last one.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param columnId - the column's uuid, already validated by ColumnIdSchema
     */
    async removeMyColumn(userId: string, procedureId: string, columnId: string){
        await this.findMyProcedure(userId, procedureId)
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



    
}