ALTER TABLE "approval_requests" ADD COLUMN IF NOT EXISTS "related_object_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "photo_url" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "session_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "assigned_pump_id" uuid;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_assigned_pump_id_pumps_id_fk'
      AND conrelid = 'public.users'::regclass
  ) THEN
    IF EXISTS (
      SELECT 1
      FROM public.users u
      LEFT JOIN public.pumps p ON p.id = u.assigned_pump_id
      WHERE u.assigned_pump_id IS NOT NULL AND p.id IS NULL
    ) THEN
      RAISE EXCEPTION 'Cannot add assigned_pump_id foreign key: orphan assignments exist.';
    END IF;
    ALTER TABLE "users"
      ADD CONSTRAINT "users_assigned_pump_id_pumps_id_fk"
      FOREIGN KEY ("assigned_pump_id") REFERENCES "public"."pumps"("id")
      ON DELETE no action ON UPDATE no action;
  END IF;
END $$;