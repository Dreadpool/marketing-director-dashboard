CREATE TABLE "creative_asset_sources" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"brand" varchar(3) NOT NULL,
	"resource_key" text,
	"last_synced_at" timestamp with time zone,
	"last_error" text,
	"lock_token" text,
	"locked_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creative_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"mime_type" text NOT NULL,
	"source_id" text NOT NULL,
	"folder_name" text NOT NULL,
	"brand" varchar(3) NOT NULL,
	"status" varchar(10) DEFAULT 'New' NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"unavailable" boolean DEFAULT false NOT NULL,
	"resource_key" text,
	"modified_time" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dashboard_login_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "creative_assets" ADD CONSTRAINT "creative_assets_source_id_creative_asset_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."creative_asset_sources"("id") ON DELETE no action ON UPDATE no action;