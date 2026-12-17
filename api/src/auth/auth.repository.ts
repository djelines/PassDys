import { Inject, Injectable } from "@nestjs/common";
import { DB } from "../db/db.module.js";
import { eq } from "drizzle-orm";
import * as schema from '../db/schema/index.js';
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { users } from "../db/schema/index.js";

@Injectable()
export class AuthRepository {
  constructor(@Inject(DB) private readonly db: NodePgDatabase<typeof schema>) {}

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
   * Inserts a user and returns the created row, or undefined if the email is already taken.
   * @param data - the columns to insert, password already hashed
   * @returns the created user, with the values filled by the database (id, created_at...), or undefined if the email is taken
   */
  async createUser(data:typeof users.$inferInsert) {
    const [newUser] = await this.db.insert(users).values(data).onConflictDoNothing({ target: users.email }).returning();
    return newUser;
  }


  async updateLastLogin(userId: string) {
    await this.db.update(users).set({ last_login_at: new Date() }).where(eq(users.id, userId));
  }
}