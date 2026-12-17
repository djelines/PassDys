import { ConflictException, Injectable } from "@nestjs/common";
import { AuthRepository } from "./auth.repository.js";
import { hash } from "argon2";
import type { SignupSchemaType } from "@pass-dys/shared";

@Injectable()
export class AuthService {
    constructor(private readonly authRepository: AuthRepository) {}
    
    /**
     * Signs a person up: rejects a taken email, hashes the password, then creates the user.
     * @param input - the signup data, already validated by SignupSchema
     * @returns the created user, without the password hash
     */
    async register(input: SignupSchemaType) {
        const existing = await this.authRepository.findUserByEmail(input.email);
        if (existing) {
            throw new ConflictException("Un compte avec cet email existe déjà.");
        }

        const user = await this.authRepository.createUser({
            first_name: input.first_name,
            email: input.email,
            password_hash: await hash(input.password),
            role: input.role,
            life_stage: input.life_stage,
            points_enabled: input.points_enabled,
            under_15: input.under_15,
            health_consent_at: new Date(),
        });

        return {id: user.id, first_name: user.first_name, email: user.email, role: user.role, life_stage: user.life_stage, points_enabled: user.points_enabled, under_15: user.under_15, health_consent_at: user.health_consent_at};
    }

}
    