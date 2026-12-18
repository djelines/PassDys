import type { CreateProcedureSchemaType } from "@pass-dys/shared";
import { ProceduresRepository } from "./procedures.repository.js";
import { Injectable, NotFoundException } from "@nestjs/common";


@Injectable()
export class ProceduresService{
    constructor(private readonly proceduresRepository:ProceduresRepository){}

    /**
     * Returns the procedures of the logged-in person, the most recently updated first.
     * @param userId - the id read from the JWT by the guard
     * @returns the person's procedures, empty if they have none
     */
    async findMine(userId: string){
        return await this.proceduresRepository.findByOwner(userId)
    }

    /**
     * Returns one procedure of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the procedure
     */
    async findOneMine(userId: string, procedureId: string){
        const procedure = await this.proceduresRepository.findOneByOwner(userId, procedureId)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable")
        }
        return procedure
    }
    
    /**
     * Creates a procedure owned by the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param data - the procedure's name, already validated by CreateProcedureSchema
     * @returns the created procedure
     */
    async createMine(userId: string, data: CreateProcedureSchemaType){
        return await this.proceduresRepository.createProcedure(userId, data.name)
    }

    /**
     * Renames a procedure of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @param data - the new name, already validated by CreateProcedureSchema
     * @returns the updated procedure
     */
    async updateMine(userId: string, procedureId: string, data: CreateProcedureSchemaType){
        const procedure = await this.proceduresRepository.updateByOwner(userId, procedureId, data.name)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable")
        }
        return procedure
    }

    /**
     * Deletes a procedure of the logged-in person, with its steps.
     * @param userId - the id read from the JWT by the guard
     * @param procedureId - the procedure's uuid, already validated by ProcedureIdSchema
     * @returns the deleted procedure's id
     */
    async removeMine(userId: string, procedureId: string){
        const procedure = await this.proceduresRepository.deleteByOwner(userId, procedureId)
        if (!procedure){
            throw new NotFoundException("Démarche introuvable")
        }
        return procedure
    }


    
}