CREATE TYPE "public"."difficulty" AS ENUM('read', 'write', 'count', 'speak', 'organize');--> statement-breakpoint
CREATE TABLE "user_difficulties" (
	"user_id" uuid NOT NULL,
	"difficulty" "difficulty" NOT NULL,
	CONSTRAINT "user_difficulties_user_id_difficulty_pk" PRIMARY KEY("user_id","difficulty")
);
--> statement-breakpoint
ALTER TABLE "user_difficulties" ADD CONSTRAINT "user_difficulties_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;