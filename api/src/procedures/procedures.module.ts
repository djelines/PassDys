import { Module } from "@nestjs/common";
import { ProceduresController } from "./procedures.controller.js";
import { ProceduresRepository } from "./procedures.repository.js";
import { ProceduresService } from "./procedures.service.js";

@Module({
    controllers: [ProceduresController],
    providers: [ProceduresService, ProceduresRepository]
})
export class ProceduresModule{}