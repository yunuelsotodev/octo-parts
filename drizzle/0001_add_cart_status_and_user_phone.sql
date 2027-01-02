CREATE TYPE "public"."CartStatus" AS ENUM('no_vendido', 'vendido');--> statement-breakpoint
ALTER TABLE "Cart" ADD COLUMN "status" "CartStatus" DEFAULT 'no_vendido' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "phoneNumber" text;