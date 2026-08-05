ALTER TABLE "participant_profiles" ADD COLUMN "waiver_accepted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "participant_profiles" ADD COLUMN "waiver_version" text;--> statement-breakpoint
ALTER TABLE "participant_profiles" ADD COLUMN "intake_answers" jsonb;--> statement-breakpoint
ALTER TABLE "participant_profiles" ADD COLUMN "intake_updated_at" timestamp with time zone;