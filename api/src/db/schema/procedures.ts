import { boolean, date, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { life_stage, users , space_shares} from "./users.js";
import { documents } from "./vault.js";

// Procedures schema enumerations
export const permission = pgEnum('permission', ['view', 'edit']);
export const label_color = pgEnum('label_color', ['green', 'violet', 'blue', 'gold', 'red', 'coral', 'navy', 'grey']);

// Procedure templates (exams, PAP, PPS, MDPH, RQTH, job), suggested by life stage.
export const procedure_templates = pgTable('procedure_templates', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 150 }).notNull(),
    description: text('description').notNull(),
    life_stage: life_stage('life_stage'),
    source_url: varchar('source_url', { length: 500 }).notNull(),
});

// Default steps of a procedure template.
export const template_steps = pgTable('template_steps', {
    id: uuid('id').primaryKey().defaultRandom(),
    template_id: uuid('template_id').notNull().references(() => procedure_templates.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description'),
    due_in_days: integer('due_in_days'), 
    position: integer('position').notNull(),
    checklist: text('checklist').array().notNull().default([]),
});

// Labels of a template step.
export const template_step_labels = pgTable('template_step_labels', {
    template_step_id: uuid('template_step_id').notNull().references(() => template_steps.id, { onDelete: 'cascade' }),
    label_id: uuid('label_id').notNull().references(() => labels.id, { onDelete: 'cascade' }),
}, (table) => [
    primaryKey({ columns: [table.template_step_id, table.label_id] })
]);

// Procedures followed by a user, from a template or from scratch.
export const procedures = pgTable('procedures', {
    id: uuid('id').primaryKey().defaultRandom(),
    owner_id: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    template_id: uuid('template_id').references(() => procedure_templates.id, { onDelete: 'set null' }),
    name: varchar('name', { length: 150 }).notNull(),
    source_url: varchar('source_url', { length: 500 }),
    due_date: date('due_date'),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Columns of a procedure's board, added or removed by its owner.
export const board_columns = pgTable("board_columns",{
    id: uuid('id').primaryKey().defaultRandom(),
    procedure_id: uuid('procedure_id').notNull().references(() => procedures.id, { onDelete: 'cascade' }),
    name : varchar('name', { length: 150 }).notNull(),
    position: integer('position').notNull(),
    is_done: boolean('is_done').notNull().default(false),

}); 

// Steps of a procedure, shown as cards on the 4-column board.
export const steps = pgTable('steps', {
    id: uuid('id').primaryKey().defaultRandom(),
    procedure_id: uuid('procedure_id').notNull().references(() => procedures.id, { onDelete: 'cascade' }),
    column_id: uuid('column_id').notNull().references(() => board_columns.id, { onDelete: 'restrict' }),
    position: integer('position').notNull(),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description'),
    due_date: date('due_date'),
    assignee_id: uuid('assignee_id').references(() => users.id, { onDelete: 'set null' }),
    document_id: uuid('document_id').references(() => documents.id, { onDelete: 'set null' }),
    reminder_sent_at: timestamp('reminder_sent_at', {withTimezone: true}),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
    updated_at: timestamp('updated_at', {withTimezone: true}).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Checklist items of a step.
export const checklist_items = pgTable('checklist_items', {
    id: uuid('id').primaryKey().defaultRandom(),
    step_id: uuid('step_id').notNull().references(() => steps.id, { onDelete: 'cascade' }),
    text: varchar('text', { length: 255 }).notNull(),
    done: boolean('done').notNull().default(false),
    position: integer('position').notNull(),
});

// Labels: the 4 default ones have no user_id and are shared by everyone; the others belong to the user who created them.
export const labels = pgTable('labels', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 24 }).notNull(),
    color: label_color('color').notNull(),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});

// Labels put on a step.
export const step_labels = pgTable('step_labels', {
    step_id: uuid('step_id').notNull().references(() => steps.id, { onDelete: 'cascade' }),
    label_id: uuid('label_id').notNull().references(() => labels.id, { onDelete: 'cascade' }),
}, (table) => [
    primaryKey({ columns: [table.step_id, table.label_id] })
]);

// People a procedure is shared with, with view or edit permission.
export const procedure_members = pgTable('procedure_members', {
    procedure_id: uuid('procedure_id').notNull().references(() => procedures.id, { onDelete: 'cascade' }),
    share_id: uuid('share_id').notNull().references(() => space_shares.id, { onDelete: 'cascade' }),
    permission: permission('permission').notNull(),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
}, (table) => [
    primaryKey({ columns: [table.procedure_id, table.share_id] })
]);

// Appointments of a user, optionally linked to a procedure.
export const appointments = pgTable('appointments', {
    id: uuid('id').primaryKey().defaultRandom(),
    user_id: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    procedure_id: uuid('procedure_id').references(() => procedures.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 150 }).notNull(),
    starts_at: timestamp('starts_at', {withTimezone: true}).notNull(),
    location: varchar('location', { length: 255 }),
    reminder_sent_at: timestamp('reminder_sent_at', {withTimezone: true}),
    created_at: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
});