import { Injectable } from "@nestjs/common";
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET!,
        });
    }

    /**
     * Called by Passport only when the token signature and expiry are valid.
     * @param payload - the decoded token content, holding only the user id
     * @returns what protected routes find in req.user
     */
    async validate(payload: { sub: string }) {
        return { userId: payload.sub };
    }
}