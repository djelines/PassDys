import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthRepository } from "./auth.repository.js";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private readonly authRepository: AuthRepository) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET!,
        });
    }

    /**
     * Called by Passport only when the token signature and expiry are valid; rejects tokens revoked at logout.
     * @param payload - the decoded token content: user id, unique token id and expiry
     * @returns what protected routes find in req.user
     */
    async validate(payload: { sub: string; jti?: string; exp: number }) {
        if (!payload.jti || await this.authRepository.isTokenRevoked(payload.jti)) {
            throw new UnauthorizedException();
        }
        return { userId: payload.sub, jti: payload.jti, exp: payload.exp };
    }
}