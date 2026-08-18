CREATE TABLE "community_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"retreat_id" text NOT NULL,
	"author_user_id" text NOT NULL,
	"author_role" "role" NOT NULL,
	"content" text,
	"photo_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "community_messages" ADD CONSTRAINT "community_messages_retreat_id_retreats_id_fk" FOREIGN KEY ("retreat_id") REFERENCES "public"."retreats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_messages" ADD CONSTRAINT "community_messages_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_messages" ADD CONSTRAINT "community_messages_photo_id_retreat_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."retreat_photos"("id") ON DELETE set null ON UPDATE no action;