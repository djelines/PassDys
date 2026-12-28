import { boolean, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users, life_stage } from "./users.js";

// One need card per user, with the school shown on it.
export const need_cards = pgTable('need_cards', {
    user_id: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
    school: varchar('school', { length: 100 }), 
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Needs written on a user's card, visible or hidden.
export const needs = pgTable('needs', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => need_cards.user_id, { onDelete: 'cascade' }),
    text: varchar('text', { length: 255 }).notNull(),
    visible: boolean('visible').notNull().default(true),
    position: integer('position').notNull(),
});

// Needs suggested for each life stage.
export const need_suggestions = pgTable('need_suggestions', {
    id: uuid('id').primaryKey().defaultRandom(),
    life_stage: life_stage('life_stage').notNull(),
    text: varchar('text', { length: 255 }).notNull(),
    position: integer('position').notNull(),
});

// Dated or not, revocable links to share a need card; only the token hash is stored.
export const card_links = pgTable('card_links', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => need_cards.user_id, { onDelete: 'cascade' }),
    name : varchar('name', { length: 100 }).notNull(), 
    token_hash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expires_at: timestamp('expires_at', {withTimezone: true}),
    active: boolean('active').notNull().default(true),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});