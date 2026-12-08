import { pgTable, uuid, text, timestamp, PgNumeric } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  firstName: text('first_name').notNull(),
  number : text('number').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
