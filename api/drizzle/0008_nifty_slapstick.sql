CREATE TYPE "public"."place_family" AS ENUM('care', 'assessment', 'studies', 'reading', 'association');--> statement-breakpoint
CREATE TYPE "public"."article_category" AS ENUM('read', 'write', 'count', 'organize', 'calm', 'app');--> statement-breakpoint
CREATE TYPE "public"."dys_type" AS ENUM('dyslexia', 'dysorthographia', 'dysgraphia', 'dyspraxia', 'dyscalculia');--> statement-breakpoint
CREATE TYPE "public"."discussion_tool" AS ENUM('chat', 'homework');--> statement-breakpoint
CREATE TYPE "public"."message_author" AS ENUM('user', 'lio');--> statement-breakpoint
CREATE TYPE "public"."message_type" AS ENUM('instruction', 'simple', 'step', 'hint', 'end');--> statement-breakpoint
CREATE TYPE "public"."tool_name" AS ENUM('write_email', 'homework', 'read', 'write', 'calculate', 'organize', 'rephrase', 'practice');--> statement-breakpoint
CREATE TABLE "places" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"family" "place_family" NOT NULL,
	"address" varchar(255) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"opening_hours" text,
	"phone" varchar(20),
	"source_url" varchar(500) NOT NULL,
	"verified_at" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_places" (
	"user_id" uuid NOT NULL,
	"place_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_places_user_id_place_id_pk" PRIMARY KEY("user_id","place_id")
);
--> statement-breakpoint
CREATE TABLE "article_dys_types" (
	"article_id" uuid NOT NULL,
	"dys_type" "dys_type" NOT NULL,
	CONSTRAINT "article_dys_types_article_id_dys_type_pk" PRIMARY KEY("article_id","dys_type")
);
--> statement-breakpoint
CREATE TABLE "articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" "article_category" NOT NULL,
	"title" varchar(150) NOT NULL,
	"description" text NOT NULL,
	"highlights" text,
	"photo" varchar(500),
	"photo_credit" varchar(255),
	"price_checked_at" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "list_items" (
	"user_id" uuid NOT NULL,
	"article_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "list_items_user_id_article_id_pk" PRIMARY KEY("user_id","article_id")
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"merchant" varchar(100) NOT NULL,
	"price" numeric(8, 2) NOT NULL,
	"url" varchar(500) NOT NULL,
	"detail" varchar(100)
);
--> statement-breakpoint
CREATE TABLE "discussions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"tool" "discussion_tool" NOT NULL,
	"subject" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"discussion_id" uuid NOT NULL,
	"author" "message_author" NOT NULL,
	"text" text NOT NULL,
	"type" "message_type",
	"suggested_tool" "tool_name",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_dys_types" ADD CONSTRAINT "article_dys_types_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_discussion_id_discussions_id_fk" FOREIGN KEY ("discussion_id") REFERENCES "public"."discussions"("id") ON DELETE cascade ON UPDATE no action;