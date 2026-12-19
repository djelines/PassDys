CREATE TABLE "board_columns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"procedure_id" uuid NOT NULL,
	"name" varchar(150) NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "steps" ADD COLUMN "column_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "board_columns" ADD CONSTRAINT "board_columns_procedure_id_procedures_id_fk" FOREIGN KEY ("procedure_id") REFERENCES "public"."procedures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_column_id_board_columns_id_fk" FOREIGN KEY ("column_id") REFERENCES "public"."board_columns"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" DROP COLUMN "status";--> statement-breakpoint
DROP TYPE "public"."step_status";