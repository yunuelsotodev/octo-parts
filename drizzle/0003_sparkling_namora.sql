CREATE TABLE "PurchaseImageRemoval" (
	"id" text PRIMARY KEY NOT NULL,
	"purchaseOrderId" text NOT NULL,
	"imageId" text NOT NULL,
	"shortName" text NOT NULL,
	"fullName" text NOT NULL,
	"extension" text NOT NULL,
	"url" text NOT NULL,
	"productId" text NOT NULL,
	"originalPurchaseOrderId" text,
	"createdAt" timestamp (3) DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "Image" ADD COLUMN "purchaseOrderId" text;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "previousProductPrice" double precision;--> statement-breakpoint
ALTER TABLE "PurchaseOrder" ADD COLUMN "createdProduct" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "PurchaseImageRemoval" ADD CONSTRAINT "PurchaseImageRemoval_purchaseOrderId_PurchaseOrder_id_fk" FOREIGN KEY ("purchaseOrderId") REFERENCES "public"."PurchaseOrder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "PurchaseImageRemoval" ADD CONSTRAINT "PurchaseImageRemoval_productId_Product_id_fk" FOREIGN KEY ("productId") REFERENCES "public"."Product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "PurchaseImageRemoval" ADD CONSTRAINT "PurchaseImageRemoval_originalPurchaseOrderId_PurchaseOrder_id_fk" FOREIGN KEY ("originalPurchaseOrderId") REFERENCES "public"."PurchaseOrder"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "PurchaseImageRemoval_purchaseOrderId_idx" ON "PurchaseImageRemoval" USING btree ("purchaseOrderId");--> statement-breakpoint
CREATE UNIQUE INDEX "PurchaseImageRemoval_purchaseOrderId_imageId_key" ON "PurchaseImageRemoval" USING btree ("purchaseOrderId","imageId");--> statement-breakpoint
ALTER TABLE "Image" ADD CONSTRAINT "Image_purchaseOrderId_PurchaseOrder_id_fk" FOREIGN KEY ("purchaseOrderId") REFERENCES "public"."PurchaseOrder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "Image_purchaseOrderId_idx" ON "Image" USING btree ("purchaseOrderId");