CREATE TABLE "retreat_photos" (
	"id" text PRIMARY KEY NOT NULL,
	"retreat_id" text NOT NULL,
	"uploaded_by_user_id" text NOT NULL,
	"blob_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "retreat_photos" ADD CONSTRAINT "retreat_photos_retreat_id_retreats_id_fk" FOREIGN KEY ("retreat_id") REFERENCES "public"."retreats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retreat_photos" ADD CONSTRAINT "retreat_photos_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;