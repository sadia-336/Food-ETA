CREATE INDEX "idx_predictions_created_at" ON "predictions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_predictions_sla_status" ON "predictions" USING btree ("sla_status");--> statement-breakpoint
CREATE INDEX "idx_predictions_traffic" ON "predictions" USING btree ("traffic_level");--> statement-breakpoint
CREATE INDEX "idx_predictions_weather" ON "predictions" USING btree ("weather");