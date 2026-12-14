ALTER TABLE "products" ADD COLUMN "code" text;--> statement-breakpoint
UPDATE "products" SET "code" = 'PROD-' || "id"::text;--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_code_unique" UNIQUE("code");
