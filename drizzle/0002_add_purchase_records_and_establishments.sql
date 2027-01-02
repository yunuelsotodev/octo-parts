CREATE TYPE "public"."PurchaseType" AS ENUM('producto', 'gasto');--> statement-breakpoint
CREATE TABLE "Establishment" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"createdAt" timestamp (3) DEFAULT now(),
	"updatedAt" timestamp (3) DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "type" "PurchaseType" DEFAULT 'producto' NOT NULL;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "salePrice" double precision;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "purchaseDate" date DEFAULT CURRENT_DATE NOT NULL;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "placeId" text;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_placeId_Establishment_id_fk" FOREIGN KEY ("placeId") REFERENCES "public"."Establishment"("id") ON DELETE set null ON UPDATE no action;