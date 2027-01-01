CREATE TABLE "auth_handoffs" (
	"id" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"code_challenge" text NOT NULL,
	"method" text,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "oidc_states" ADD COLUMN "handoff" jsonb;--> statement-breakpoint
CREATE INDEX "auth_handoffs_user_id_index" ON "auth_handoffs" ("user_id");--> statement-breakpoint
CREATE INDEX "auth_handoffs_expires_at_index" ON "auth_handoffs" ("expires_at");--> statement-breakpoint
ALTER TABLE "auth_handoffs" ADD CONSTRAINT "auth_handoffs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;