CREATE TABLE `wedding_list_purchases` (
	`order_id` text PRIMARY KEY NOT NULL,
	`list_id` text,
	`customer_id` text NOT NULL,
	`paid_at` integer NOT NULL,
	`starts_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`refunded_at` integer,
	FOREIGN KEY (`list_id`) REFERENCES `lists`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `wedding_purchases_list_expiry` ON `wedding_list_purchases` (`list_id`,`expires_at`);--> statement-breakpoint
ALTER TABLE `lists` ADD `publicExpiry` integer;