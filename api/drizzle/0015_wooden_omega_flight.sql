ALTER TABLE "template_step_labels" DROP CONSTRAINT "template_step_labels_template_step_id_label_pk";--> statement-breakpoint
ALTER TABLE "template_step_labels" ADD COLUMN "label_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "template_step_labels" ADD CONSTRAINT "template_step_labels_template_step_id_label_id_pk" PRIMARY KEY("template_step_id","label_id");--> statement-breakpoint
ALTER TABLE "template_steps" ADD COLUMN "checklist" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "template_step_labels" ADD CONSTRAINT "template_step_labels_label_id_labels_id_fk" FOREIGN KEY ("label_id") REFERENCES "public"."labels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_step_labels" DROP COLUMN "label";--> statement-breakpoint
DROP TYPE "public"."step_label";