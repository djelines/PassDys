ALTER TABLE "board_columns" ADD COLUMN "is_done" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "procedures" ADD COLUMN "due_date" date;--> statement-breakpoint
UPDATE "board_columns" SET "is_done" = true WHERE "name" = 'Fait';