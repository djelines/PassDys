import { boolean, integer, pgEnum, pgTable, primaryKey, timestamp, unique, uuid, varchar, type AnyPgColumn } from "drizzle-orm/pg-core";

// Users schema enumerations
export const user_role = pgEnum('user_role', ['child', 'adult', 'parent']);
export const life_stage = pgEnum('life_stage', ['primary', 'middle_school', 'high_school', 'higher_ed', 'working']);
export const font = pgEnum('font', ['atkinson', 'figtree', 'opendyslexic']); 
export const text_size = pgEnum('text_size', ['normal', 'large', 'extra_large']);
export const spacing = pgEnum('spacing', ['normal', 'wide', 'extra_wide']);
export const theme = pgEnum('theme', ['light', 'dark', 'auto']);
export const voice_speed = pgEnum('voice_speed', ['slow', 'normal', 'fast']);
export const reading_guide = pgEnum('reading_guide', ['none', 'ruler', 'mask']);
export const difficulty = pgEnum('difficulty', ['read', 'write', 'count', 'speak', 'organize']);
export const permission = pgEnum('permission', ['view', 'edit']);

// Accounts of children, adults and parents.
export const users = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),
    first_name: varchar('first_name', { length: 100 }).notNull(),
    email: varchar('email', { length: 254 }).notNull().unique(),
    password_hash: varchar('password_hash', { length: 255 }).notNull(),
    role: user_role('role').notNull(),
    life_stage: life_stage('life_stage'),
    under_15: boolean('under_15').notNull().default(false),
    parental_consent_at: timestamp('parental_consent_at', {withTimezone: true}),
    parental_consent_by: uuid('parental_consent_by').references((): AnyPgColumn => users.id, { onDelete: 'set null' }),
    health_consent_at: timestamp('health_consent_at', {withTimezone: true}),
    points_enabled: boolean('points_enabled').notNull().default(true),
    points: integer('points').notNull().default(0),
    last_login_at: timestamp('last_login_at', {withTimezone: true}).notNull().defaultNow(),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Ids (jti) of JWTs revoked at logout, kept until the token expires.
export const revoked_tokens = pgTable('revoked_tokens', {
    jti: uuid('jti').primaryKey(),
    expires_at: timestamp('expires_at', {withTimezone: true}).notNull(),
});

// Reading comfort and reminder settings, one row per user.
export const settings = pgTable('settings', {
    user_id: uuid('user_id').primaryKey().references((): AnyPgColumn => users.id, { onDelete: 'cascade' }),
    font: font('font').notNull().default('atkinson'),
    text_size: text_size('text_size').notNull().default('normal'),
    spacing: spacing('spacing').notNull().default('normal'),
    high_contrast: boolean('high_contrast').notNull().default(false),
    theme: theme('theme').notNull().default('auto'),
    sound: boolean('sound').notNull().default(false),
    voice_speed: voice_speed('voice_speed').notNull().default('normal'),
    reading_guide: reading_guide('reading_guide').notNull().default('none'),
    underlined_links: boolean('underlined_links').notNull().default(false),
    large_cursor: boolean('large_cursor').notNull().default(false),
    reduced_motion: boolean('reduced_motion').notNull().default(false),
    app_reminders: boolean('app_reminders').notNull().default(true),
    email_reminders: boolean('email_reminders').notNull().default(true),
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date())
});

// Difficulties chosen at signup, used to highlight Lio tools.
export const user_difficulties = pgTable('user_difficulties', {
    user_id: uuid('user_id').notNull().references((): AnyPgColumn => users.id, { onDelete: 'cascade' }),
    difficulty: difficulty('difficulty').notNull(),  
}, (table) => [
    primaryKey({ columns: [table.user_id, table.difficulty] })
]); 

// Invitations to share a user's space with a parent, teacher, carer or guest.
export const space_shares = pgTable('space_shares', {
    id: uuid('id').primaryKey().defaultRandom(),
    owner_id: uuid('owner_id').notNull().references((): AnyPgColumn => users.id, { onDelete: 'cascade' }),
    invitee_id: uuid('invitee_id').references((): AnyPgColumn => users.id, { onDelete: 'cascade' }),
    invitee_email: varchar('invitee_email', { length: 254 }).notNull(),
    permission: permission('permission').notNull().default('view'),
    share_procedures: boolean('share_procedures').notNull().default(false),
    share_appointments: boolean('share_appointments').notNull().default(false),
    share_documents: boolean('share_documents').notNull().default(false),
    token_hash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expires_at: timestamp('expires_at', {withTimezone: true}).notNull(),
    accepted_at: timestamp('accepted_at', {withTimezone: true}),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
}, (table) => [
    unique().on(table.owner_id, table.invitee_id)   
]);