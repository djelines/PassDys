import { customType, integer, pgEnum, pgTable, primaryKey, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users, space_shares } from "./users.js";

// Raw bytes column: Drizzle has no built-in bytea, so we declare it.
const bytea = customType<{ data: Buffer }>({
    dataType() {
        return 'bytea';
    },
});

// Vault schema enumerations
export const document_type = pgEnum('document_type', ['pdf', 'image', 'text']);

// Vault folders of a user.
export const folders = pgTable('folders', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    color: varchar('color', { length: 7 }).notNull(),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});

// Document metadata; the encrypted file itself is in S3 storage.
export const documents = pgTable('documents', {
    id: uuid('id').primaryKey().defaultRandom(),
    folder_id: uuid('folder_id').notNull().references(() => folders.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    type: document_type('type').notNull(),
    size_kb: integer('size_kb').notNull(),
    storage_key: varchar('storage_key', { length: 255 }).notNull().unique(),
    iv: bytea('iv').notNull(),
    auth_tag: bytea('auth_tag').notNull(),
    added_at: timestamp('added_at', {withTimezone: true}).notNull().defaultNow(),
});

// Documents shared with a person, revocable one by one.
export const document_shares = pgTable('document_shares', {
    document_id: uuid('document_id').notNull().references(() => documents.id, { onDelete: 'cascade' }),
    share_id: uuid('share_id').notNull().references(() => space_shares.id, { onDelete: 'cascade' }),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
}, (table) => [
    primaryKey({ columns: [table.document_id, table.share_id] })
]);