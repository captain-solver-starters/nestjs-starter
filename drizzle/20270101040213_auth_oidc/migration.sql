CREATE TABLE "oidc_accounts" (
	"provider" text,
	"subject" text,
	"user_id" uuid NOT NULL,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "oidc_accounts_pkey" PRIMARY KEY("provider","subject")
);
--> statement-breakpoint
CREATE TABLE "oidc_states" (
	"state" text PRIMARY KEY,
	"provider" text NOT NULL,
	"nonce" text,
	"code_verifier" text NOT NULL,
	"redirect_to" text,
	"link" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "oidc_accounts_user_id_index" ON "oidc_accounts" ("user_id");--> statement-breakpoint
CREATE INDEX "oidc_states_expires_at_index" ON "oidc_states" ("expires_at");--> statement-breakpoint
ALTER TABLE "oidc_accounts" ADD CONSTRAINT "oidc_accounts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;