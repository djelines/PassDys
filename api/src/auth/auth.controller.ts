import { BadRequestException, Controller, HttpCode, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { ZBody } from "nest-zod/swagger";
import { z } from "zod";
import { AuthService } from "./auth.service.js";
import { LoginSchema, type LoginSchemaType, SignupSchema, type SignupSchemaType } from "@pass-dys/shared";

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

    /**
     * Logs a person in from the validated email and password.
     * @param body - the login data, validated by LoginSchema
     * @returns the user, without the password hash
     */
    @Post("login")
    @HttpCode(200)
    login(
        @ZBody(LoginSchema, {
            validation: {
                exceptionFactory: (error) =>
                    new BadRequestException({ message: 'Données invalides.', errors: z.flattenError(error).fieldErrors }),
            },
        })
        body: LoginSchemaType,
    ) {
        return this.authService.login(body);
    }
}