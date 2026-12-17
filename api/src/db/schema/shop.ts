import { date, numeric, pgEnum, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users.js";

// Shop schema enumerations
export const article_category = pgEnum('article_category', ['read', 'write', 'count', 'organize', 'calm', 'app']);
export const dys_type = pgEnum('dys_type', ['dyslexia', 'dysorthographia', 'dysgraphia', 'dyspraxia', 'dyscalculia', 'dysphasia']);

// Shop articles; nothing is sold, only merchant links are shown.
export const articles = pgTable('articles', {
    id: uuid('id').primaryKey().defaultRandom(),
    category: article_category('category').notNull(),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description').notNull(),
    highlights: text('highlights'),
    photo: varchar('photo', { length: 500 }),
    photo_credit: varchar('photo_credit', { length: 255 }),
    price_checked_at: date('price_checked_at').notNull(),
});

// Dys types an article can help with.
export const article_dys_types = pgTable('article_dys_types', {
    article_id: uuid('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
    dys_type: dys_type('dys_type').notNull(),
}, (table) => [
    primaryKey({ columns: [table.article_id, table.dys_type] })
]);

// Merchant offers (price and link) for an article.
export const offers = pgTable('offers', {
    id: uuid('id').primaryKey().defaultRandom(),
    article_id: uuid('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
    merchant: varchar('merchant', { length: 100 }).notNull(),
    price: numeric('price', { precision: 8, scale: 2 }).notNull(),
    url: varchar('url', { length: 500 }).notNull(),
    detail: varchar('detail', { length: 100 }),
});

// Articles saved in a user's list.
export const list_items = pgTable('list_items', {
    user_id: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    article_id: uuid('article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
}, (table) => [
    primaryKey({ columns: [table.user_id, table.article_id] })
]);
