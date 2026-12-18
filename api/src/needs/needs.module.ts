import { Module } from "@nestjs/common";
import { NeedsController } from "./needs.controller.js";
import { NeedsRepository } from "./needs.repository.js";
import { NeedsService } from "./needs.service.js";

@Module({
    controllers: [NeedsController],
    providers: [NeedsService, NeedsRepository]
})
export class NeedsModule {}