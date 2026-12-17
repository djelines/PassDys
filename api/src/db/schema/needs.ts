import { boolean, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users, life_stage } from "./users.js";

// Needs schema card 
export const need_cards = pgTable('need_cards', {
    user_id: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
    school: varchar('school', { length: 100 }), 
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Needs schema
export const needs = pgTable('needs', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => need_cards.user_id, { onDelete: 'cascade' }),
    text: varchar('text', { length: 255 }).notNull(),
    visible: boolean('visible').notNull().default(true),
    position: integer('position').notNull(),
});

// Needs suggestions schema
export const need_suggestions = pgTable('need_suggestions', {
    id: uuid('id').primaryKey().defaultRandom(),
    life_stage: life_stage('life_stage').notNull(),
    text: varchar('text', { length: 255 }).notNull(),
    position: integer('position').notNull(),
});

// Needs card links schema
export const card_links = pgTable('card_links', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => need_cards.user_id, { onDelete: 'cascade' }),
    token_hash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expires_at: timestamp('expires_at', {withTimezone: true}).notNull(),
    active: boolean('active').notNull().default(true),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});