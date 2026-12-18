import { BadRequestException, Controller, Get, HttpCode, Post, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { ZBody } from "nest-zod/swagger";
import { z } from "zod";
import { AuthService } from "./auth.service.js";
import { LoginSchema, type LoginSchemaType, SignupSchema, type SignupSchemaType } from "@pass-dys/shared";
import { AuthGuard } from "@nestjs/passport";
import { Throttle } from "@nestjs/throttler";


@ApiTags("auth")
@Controller("auth")
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    /**
     * Creates an account from the validated signup data.
     * @param body - the signup data, validated by SignupSchema
     * @returns the created user, without the password hash
     */
    @Post("register")
    @Throttle({ default: { limit: 5 } })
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
     * @returns a signed JWT; the profile is read with GET /auth/me
     */
    @Post("login")
    @HttpCode(200)
    @Throttle({ default: { limit: 5 } })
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

    /**
     * Returns the account of the person who sent a valid token.
     * @param req - the request, where the JWT guard put the user id
     * @returns the user, without the password hash
     */
    @Get("me")
    @UseGuards(AuthGuard("jwt"))
    @ApiBearerAuth()
    me(@Req() req: {user : {userId: string}}) {
        return this.authService.me(req.user.userId);
    }
}