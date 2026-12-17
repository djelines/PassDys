import { BadRequestException, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { ZBody } from "nest-zod/swagger";
import { z } from "zod";
import { AuthService } from "./auth.service.js";
import { SignupSchema, type SignupSchemaType } from "@pass-dys/shared";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    /**
     * Creates an account from the validated signup data.
     * @param body - the signup data, validated by SignupSchema
     * @returns the created user, without the password hash
     */
    @Post("signup")
    register(
        @ZBody(SignupSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error).fieldErrors }),
            },
        })
        body: SignupSchemaType,
    ) {
        return this.authService.register(body);
    }
}