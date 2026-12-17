import { pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users.js";

// Discussion tool schema 
export const discussion_tool = pgEnum('discussion_tool', ['chat', 'homework']);
export const message_author = pgEnum('message_author', ['user', 'lio']);
export const message_type = pgEnum('message_type', ['instruction', 'simple', 'step', 'hint', 'end']);
export const tool_name = pgEnum('tool_name', ['write_email', 'homework', 'read', 'write', 'calculate', 'organize', 'rephrase', 'practice']);

// Conversations between a user and Lio, by tool.
export const discussions = pgTable('discussions', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    tool: discussion_tool('tool').notNull(),
    subject: varchar('subject', { length: 100 }),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});

// Messages of a conversation, written by the user or by Lio.
export const messages = pgTable('messages', {
    id: uuid('id').primaryKey().defaultRandom(),
    discussion_id: uuid('discussion_id').notNull().references(() => discussions.id, { onDelete: 'cascade' }),
    author: message_author('author').notNull(),
    text: text('text').notNull(),
    type: message_type('type'),
    suggested_tool: tool_name('suggested_tool'),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});
