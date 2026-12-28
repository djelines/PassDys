import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { AuthRepository } from "./auth.repository.js";
import { hash, verify } from "argon2";
import { NEED_SUGGESTIONS, UpdateProfileSchemaType, type LoginSchemaType, type SignupSchemaType } from "@pass-dys/shared";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "node:crypto";

@Injectable()
export class AuthService {
    constructor(private readonly authRepository: AuthRepository, private readonly jwtService: JwtService) {}
    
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
        if (!user) {
            throw new ConflictException("Un compte avec cet email existe déjà.");
        }
        
        // Insert the difficulties chosen at signup, if any
        await this.authRepository.createDifficulties(user.id, input.difficulties);
        
        // Insert the settings chosen at signup, if any
        await this.authRepository.createSettings(user.id, input.settings);

        // Create the need card, then fill it with the needs suggested for the chosen difficulties, if any
        await this.authRepository.createNeedCard(user.id);
        // For each chosen difficulty, take its suggested needs; only the first one of each difficulty is visible
        const needs = input.difficulties.flatMap((difficulty)=> NEED_SUGGESTIONS[difficulty].map((text, index) => ({text, visible: index === 0})))
        await this.authRepository.createNeeds(user.id, needs)
        
        return {id: user.id, first_name: user.first_name, email: user.email, role: user.role, life_stage: user.life_stage, points_enabled: user.points_enabled, under_15: user.under_15, health_consent_at: user.health_consent_at};
    }

    /**
     * Logs a person in: finds the user by email and checks the password against its hash.
     * Same error for an unknown email and a wrong password, so nobody can tell which emails have an account.
     * @param input - the login data, already validated by LoginSchema
     * @returns a signed JWT (valid 1 h, holding the user id and a unique jti); the profile is read with GET /auth/me
     */
    async login(input: LoginSchemaType) {
        const user = await this.authRepository.findUserByEmail(input.email);
        if (!user) {
            throw new UnauthorizedException("Email ou mot de passe incorrect.");
        }
        const valid = await verify(user.password_hash, input.password);
        if (!valid) {
            throw new UnauthorizedException("Email ou mot de passe incorrect.");
        }
        await this.authRepository.updateLastLogin(user.id);
        const token = await this.jwtService.signAsync({ sub: user.id}, { jwtid: randomUUID() });
        return {token};
    }

    /**
     * Returns the account of the logged-in person.
     * @param userId - the id read from the JWT by the guard
     * @returns the user without the password hash, with their difficulties and settings
     */
    async me(userId: string) {
        const user = await this.authRepository.findUserById(userId);
        if (!user) {
            throw new NotFoundException("Utilisateur introuvable.");
        }
        const difficulties = await this.authRepository.findDifficultiesByUserId(user.id);
        const settings = await this.authRepository.findSettingsByUserId(user.id);
        return {id: user.id, first_name: user.first_name, email: user.email, role: user.role, life_stage: user.life_stage, points_enabled: user.points_enabled, under_15: user.under_15, health_consent_at: user.health_consent_at, difficulties, settings};
    }

    /**
     * Changes the profile of the logged-in person: only the first name for now.
     * @param userId - the id read from the JWT by the guard
     * @param input - the new first name, already validated by UpdateProfileSchema
     * @returns the new first name
     */
    async updateMe(userId: string, input: UpdateProfileSchemaType){
        const user = await this.authRepository.updateFirstName(userId, input.first_name)
        if (!user){
            throw new NotFoundException("Utilisateur introuvable.");
        }
        return user 
    }

    /**
     * Logs this device out: revokes the token it sent, then deletes the revoked tokens that have expired.
     * @param jti - the unique id of the token to revoke
     * @param exp - the token's expiry, in seconds since 1970 (JWT format)
     */
    async logout(jti: string, exp: number) {
        await this.authRepository.revokeToken(jti, new Date(exp * 1000));
        await this.authRepository.deleteExpiredTokens();
    }

    

}
    
