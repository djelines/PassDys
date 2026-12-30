import { SharingService } from './sharing.service.js';
import { SharingRepository } from './sharing.repository.js';
import { SharingController } from './sharing.controller.js';
import { ProceduresModule } from '../procedures/procedures.module.js';
import { Module } from "@nestjs/common";

@Module({
    imports: [ProceduresModule],
    controllers: [SharingController],
    providers: [SharingService, SharingRepository]
})
export class SharingModule {}