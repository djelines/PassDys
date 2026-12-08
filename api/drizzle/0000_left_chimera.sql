CREATE TYPE "public"."life_stage" AS ENUM('primary', 'middle_school', 'high_school', 'higher_ed', 'working');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('child', 'adult', 'parent');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" "user_role" NOT NULL,
	"life_stage" "life_stage",
	"under_15" boolean DEFAULT false NOT NULL,
	"parental_consent_at" timestamp with time zone,
	"parental_consent_by" uuid,
	"health_consent_at" timestamp with time zone,
	"points_enabled" boolean DEFAULT true NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"last_login_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_parental_consent_by_users_id_fk" FOREIGN KEY ("parental_consent_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;