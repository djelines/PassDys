ALTER TABLE "space_shares" ADD COLUMN "permission" "permission" DEFAULT 'view' NOT NULL;--> statement-breakpoint
ALTER TABLE "space_shares" ADD COLUMN "share_procedures" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "space_shares" ADD COLUMN "share_appointments" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "space_shares" ADD COLUMN "share_documents" boolean DEFAULT false NOT NULL;