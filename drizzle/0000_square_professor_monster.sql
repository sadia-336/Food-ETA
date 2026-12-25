CREATE TABLE "predictions" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"distance_km" real NOT NULL,
	"weather" text NOT NULL,
	"traffic_level" text NOT NULL,
	"time_of_day" text NOT NULL,
	"vehicle_type" text NOT NULL,
	"preparation_time_min" integer NOT NULL,
	"courier_experience_yrs" real NOT NULL,
	"predicted_eta_min" real NOT NULL,
	"sla_threshold_min" real NOT NULL,
	"sla_status" text NOT NULL,
	"estimated_fee_bdt" real NOT NULL,
	"fee_breakdown_json" text NOT NULL
);
