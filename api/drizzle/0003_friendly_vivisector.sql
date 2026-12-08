CREATE TYPE "public"."share_role" AS ENUM('parent', 'teacher', 'carer', 'guest');--> statement-breakpoint
CREATE TABLE "space_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"invitee_id" uuid,
	"invitee_email" varchar(254) NOT NULL,
	"role" "share_role" NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "space_shares_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "space_shares_owner_id_invitee_id_unique" UNIQUE("owner_id","invitee_id")
);
--> statement-breakpoint
ALTER TABLE "space_shares" ADD CONSTRAINT "space_shares_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_shares" ADD CONSTRAINT "space_shares_invitee_id_users_id_fk" FOREIGN KEY ("invitee_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;