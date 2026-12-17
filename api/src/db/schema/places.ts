import { date, doublePrecision, pgEnum, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users.js";

// Places schema enumeration
export const place_family = pgEnum('place_family', ['care', 'assessment', 'studies', 'reading', 'association']);

// Places curated by hand, with their source and verification date.
export const places = pgTable('places', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    family: place_family('family').notNull(),
    address: varchar('address', { length: 255 }).notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    opening_hours: text('opening_hours'),
    phone: varchar('phone', { length: 20 }),
    source_url: varchar('source_url', { length: 500 }).notNull(),
    verified_at: date('verified_at').notNull(),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});

// Places saved by a user.
export const saved_places = pgTable('saved_places', {
    user_id: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    place_id: uuid('place_id').notNull().references(() => places.id, { onDelete: 'cascade' }),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
}, (table) => [
    primaryKey({ columns: [table.user_id, table.place_id] })
]);
