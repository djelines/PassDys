ALTER TABLE "card_links" ALTER COLUMN "expires_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "card_links" ADD COLUMN "name" varchar(100) NOT NULL;