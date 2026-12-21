CREATE TYPE "public"."staff_role" AS ENUM('admin', 'cashier');--> statement-breakpoint
CREATE TABLE "staff" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "staff_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "staff_role" DEFAULT 'cashier' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_sale_id_sales_id_fk";
--> statement-breakpoint
ALTER TABLE "sales" ADD COLUMN "cashier_id" integer;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_cashier_id_staff_id_fk" FOREIGN KEY ("cashier_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sales_created_at_index" ON "sales" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "sales_cashier_date_idx" ON "sales" USING btree ("cashier_id","created_at");--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "sale_id";