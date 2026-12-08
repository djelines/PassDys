CREATE TYPE "public"."font" AS ENUM('atkinson', 'figtree', 'opendyslexic');--> statement-breakpoint
CREATE TYPE "public"."reading_guide" AS ENUM('none', 'ruler', 'mask');--> statement-breakpoint
CREATE TYPE "public"."spacing" AS ENUM('normal', 'wide', 'extra_wide');--> statement-breakpoint
CREATE TYPE "public"."text_size" AS ENUM('normal', 'large', 'extra_large');--> statement-breakpoint
CREATE TYPE "public"."theme" AS ENUM('light', 'dark', 'auto');--> statement-breakpoint
CREATE TYPE "public"."voice_speed" AS ENUM('slow', 'normal', 'fast');--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"font" "font" DEFAULT 'atkinson' NOT NULL,
	"text_size" text_size DEFAULT 'normal' NOT NULL,
	"spacing" "spacing" DEFAULT 'normal' NOT NULL,
	"high_contrast" boolean DEFAULT false NOT NULL,
	"theme" "theme" DEFAULT 'auto' NOT NULL,
	"sound" boolean DEFAULT false NOT NULL,
	"voice_speed" "voice_speed" DEFAULT 'normal' NOT NULL,
	"reading_guide" "reading_guide" DEFAULT 'none' NOT NULL,
	"underlined_links" boolean DEFAULT false NOT NULL,
	"large_cursor" boolean DEFAULT false NOT NULL,
	"reduced_motion" boolean DEFAULT false NOT NULL,
	"app_reminders" boolean DEFAULT true NOT NULL,
	"email_reminders" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;