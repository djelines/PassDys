import { BadRequestException, Controller, Get, Patch, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AuthGuard } from "@nestjs/passport";
import { SettingsService } from "./settings.service.js";
import { ZBody } from "nest-zod/swagger";
import { z } from "zod";
import { UpdateSettingsSchema, type UpdateSettingsSchemaType } from "@pass-dys/shared";

@ApiTags("settings")
@Controller("settings")
export class SettingsController{
    constructor(private readonly settingsService:SettingsService){}

    /**
     * Returns the settings of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @returns the user's settings, without user_id and updated_at
     */
    @Get()
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    findMySettings(@Req() req: {user: {userId:string}}){
        return this.settingsService.findMySettings(req.user.userId)
    }

    /**
     * Changes the settings of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @param body - the settings to change, validated by UpdateSettingsSchema
     * @returns the updated settings
     */
    @Patch()
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    updateMySettings(
        @Req() req: { user: { userId: string } },
        @ZBody(UpdateSettingsSchema, {
            validation : {
                exceptionFactory: (error) =>
                    new BadRequestException({message: "Données invalides.", errors: z.flattenError(error)})

            }
        })
        body: UpdateSettingsSchemaType
    ){
        return this.settingsService.updateMySettings(req.user.userId, body)
    }
}