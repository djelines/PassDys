CREATE TABLE "document_shares" (
	"document_id" uuid NOT NULL,
	"share_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_shares_document_id_share_id_pk" PRIMARY KEY("document_id","share_id")
);
--> statement-breakpoint
ALTER TABLE "document_shares" ADD CONSTRAINT "document_shares_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_shares" ADD CONSTRAINT "document_shares_share_id_space_shares_id_fk" FOREIGN KEY ("share_id") REFERENCES "public"."space_shares"("id") ON DELETE cascade ON UPDATE no action;