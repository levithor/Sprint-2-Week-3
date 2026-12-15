ALTER TABLE "sale_items" DROP CONSTRAINT "sale_items_sale_id_sales_id_fk";
--> statement-breakpoint
ALTER TABLE "sale_items" DROP CONSTRAINT "sale_items_product_id_products_id_fk";
--> statement-breakpoint
ALTER TABLE "sales" DROP CONSTRAINT "sales_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "sale_items" ALTER COLUMN "unit_price" SET DATA TYPE numeric(10, 2);--> statement-breakpoint
ALTER TABLE "sales" ALTER COLUMN "total" SET DATA TYPE numeric(12, 2);--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "cash_received" numeric(12, 2);
ALTER TABLE "sales" ADD COLUMN "change_given" numeric(12, 2);

UPDATE "sales"
SET "cash_received" = "total",
    "change_given" = 0
WHERE "cash_received" IS NULL
   OR "change_given" IS NULL;

ALTER TABLE "sales"
    ALTER COLUMN "cash_received" SET NOT NULL;
ALTER TABLE "sales"
    ALTER COLUMN "change_given" SET NOT NULL;ALTER TABLE "sales" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_items_product_idx" ON "sale_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "sales_user_idx" ON "sales" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_product_unique" UNIQUE("sale_id","product_id");--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_quantity_check" CHECK ("sale_items"."quantity" > 0);--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_price_check" CHECK ("sale_items"."unit_price" >= 0);--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_total_check" CHECK ("sales"."total" >= 0);--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_cash_received_check" CHECK ("sales"."cash_received" >= "sales"."total");--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_change_check" CHECK ("sales"."change_given" =
            "sales"."cash_received" - "sales"."total");