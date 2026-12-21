CREATE INDEX "sales_created_at_idx" ON "sales" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "sales_cashier_created_at_idx" ON "sales" USING btree ("cashier_id","created_at");