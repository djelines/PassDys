CREATE TYPE "public"."label_color" AS ENUM('green', 'violet', 'blue', 'gold', 'red', 'coral', 'navy', 'grey');--> statement-breakpoint
CREATE TABLE "labels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(24) NOT NULL,
	"color" "label_color" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "step_labels" DROP CONSTRAINT "step_labels_step_id_label_pk";--> statement-breakpoint
ALTER TABLE "step_labels" ADD COLUMN "label_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "step_labels" ADD CONSTRAINT "step_labels_step_id_label_id_pk" PRIMARY KEY("step_id","label_id");--> statement-breakpoint
ALTER TABLE "labels" ADD CONSTRAINT "labels_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_labels" ADD CONSTRAINT "step_labels_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "step_labels" DROP COLUMN "label";