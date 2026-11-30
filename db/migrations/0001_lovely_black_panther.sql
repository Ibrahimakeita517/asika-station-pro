CREATE TABLE "pompiste_debts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pompiste_id" text NOT NULL,
	"shift_id" uuid,
	"receipt_id" uuid,
	"amount" numeric(20, 2) NOT NULL,
	"status" text DEFAULT 'UNPAID' NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"paid_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"subscription" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD COLUMN "status" text DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD COLUMN "requested_by_id" text;--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD COLUMN "approved_by_id" text;--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD COLUMN "approved_at" timestamp;--> statement-breakpoint
ALTER TABLE "meter_readings" ADD COLUMN "is_handover" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "pompiste_debts" ADD CONSTRAINT "pompiste_debts_pompiste_id_users_id_fk" FOREIGN KEY ("pompiste_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pompiste_debts" ADD CONSTRAINT "pompiste_debts_shift_id_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "public"."shifts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pompiste_debts" ADD CONSTRAINT "pompiste_debts_receipt_id_cash_receipts_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."cash_receipts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD CONSTRAINT "fuel_prices_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_prices" ADD CONSTRAINT "fuel_prices_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;