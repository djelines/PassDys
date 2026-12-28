import { Inject, Injectable } from "@nestjs/common";
import { DB } from "../db/db.module.js";
import { eq, lt } from "drizzle-orm";
import * as schema from '../db/schema/index.js';
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { users, user_difficulties, need_cards, revoked_tokens } from "../db/schema/index.js";
import type { SignupSchemaType } from "@pass-dys/shared";

@Injectable()
export class AuthRepository {
  constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>) {}

  /**
   * Inserts a user and returns the created row, or undefined if the email is already taken.
   * @param data - the columns to insert, password already hashed
   * @returns the created user, with the values filled by the database (id, created_at...), or undefined if the email is taken
   */
  async createUser(data:typeof users.$inferInsert) {
    const [newUser] = await this.db.insert(users).values(data).onConflictDoNothing({ target: users.email }).returning();
    return newUser;
  }

  /**
   * Inserts the difficulties chosen at signup, one row per difficulty; does nothing if the list is empty.
   * @param userId - the user's uuid
   * @param difficulties - the difficulties chosen at signup, already validated by SignupSchema
   */
  async createDifficulties(userId: string, difficulties: SignupSchemaType["difficulties"]) {
    if (difficulties.length === 0) {
      return;
    }
    await this.db.insert(user_difficulties).values(difficulties.map((difficulty) => ({ user_id: userId, difficulty })));
  }

  /**
   * Inserts the settings row of a user; choices not sent take the database defaults.
   * @param userId - the user's uuid
   * @param settings - the reading comfort chosen at signup, possibly empty
   */
  async createSettings(userId: string, settings: SignupSchemaType["settings"]) {
    await this.db.insert(schema.settings).values({ user_id: userId, ...settings });
  }

  /**
   * Creates the empty need card of a user.
   * @param userId - the user's uuid
   */
  async createNeedCard(userId:string){
    await this.db.insert(need_cards).values({user_id:userId})
  }

  /**
   * Inserts needs on a user's card, in the given order; does nothing if the list is empty.
   * @param userId - the user's uuid, which is also the card's id
   * @param needs - the need texts and whether each one is visible, already chosen by the service
   */
  async createNeeds(userId:string, needs:{text: string; visible: boolean}[]){
    if (needs.length === 0){
      return;
    }
    await this.db.insert(schema.needs).values(needs.map((need, index) => ({user_id:userId, text: need.text, visible: need.visible, position:index})));
  }

  /**
   * Returns the user with this email, or undefined.
   * A select always returns a list of rows, so we keep the first one.
   * @param email - the email to look for
   * @returns the user row, or undefined if no user has this email
   */
  async findUserByEmail(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  }

  /**
   * Returns the user with this id, or undefined.
   * @param id - the user's uuid
   * @returns the user row, or undefined if no user has this id
   */
  async findUserById(id: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  /**
   * Returns the difficulties a user chose, as a plain list.
   * @param userId - the user's uuid
   * @returns the difficulties, empty if the user chose none
   */
  async findDifficultiesByUserId(userId: string) {
    const rows = await this.db.select().from(user_difficulties).where(eq(user_difficulties.user_id, userId));
    return rows.map((row) => row.difficulty);
  }

  /**
   * Returns the settings row of a user, or undefined.
   * @param userId - the user's uuid
   * @returns the user's settings, or undefined if the user has no settings row
   */
  async findSettingsByUserId(userId: string) {
    const [settings] = await this.db.select().from(schema.settings).where(eq(schema.settings.user_id, userId)).limit(1);
    return settings;
  }

  /**
   * Saves the current date as the user's last login.
   * @param userId - the user's uuid
   */
  async updateLastLogin(userId: string) {
    await this.db.update(users).set({ last_login_at: new Date() }).where(eq(users.id, userId));
  }

  /**
   * Changes the first name of a user.
   * @param userId - the user's uuid, read from the JWT
   * @param firstName - the new first name, already validated by UpdateProfileSchema
   * @returns the new first name, or undefined if no user has this id
   */
  async updateFirstName(userId: string, firstName: string){
    const [user] = await this.db.update(users).set({ first_name : firstName }).where(eq(users.id, userId)).returning({ first_name : users.first_name })
    return user 
  }

  /**
   * Saves the id of a revoked token; does nothing if it is already revoked.
   * @param jti - the token's unique id
   * @param expiresAt - when the token expires, after which the row is no longer needed
   */
  async revokeToken(jti: string, expiresAt: Date) {
    await this.db.insert(revoked_tokens).values({ jti, expires_at: expiresAt }).onConflictDoNothing();
  }

  /**
   * Deletes the revoked tokens that have expired: their signature already refuses them.
   */
  async deleteExpiredTokens() {
    await this.db.delete(revoked_tokens).where(lt(revoked_tokens.expires_at, new Date()));
  }

  /**
   * Tells whether a token was revoked at logout.
   * @param jti - the token's unique id
   * @returns true if the token is revoked
   */
  async isTokenRevoked(jti: string) {
    const [row] = await this.db.select({ jti: revoked_tokens.jti }).from(revoked_tokens).where(eq(revoked_tokens.jti, jti)).limit(1);
    return row !== undefined;
  }
}