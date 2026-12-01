DROP INDEX `fulfillments_item_unique`;--> statement-breakpoint
ALTER TABLE `fulfillments` ADD `amount` real;--> statement-breakpoint
CREATE INDEX `fulfillments_item_idx` ON `fulfillments` (`item`);--> statement-breakpoint
CREATE UNIQUE INDEX `fulfillments_item_full_unique` ON `fulfillments` (`item`) WHERE "fulfillments"."amount" is null;--> statement-breakpoint
ALTER TABLE `items` ADD `allowContributions` integer DEFAULT 0 NOT NULL;