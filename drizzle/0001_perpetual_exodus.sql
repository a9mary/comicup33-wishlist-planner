CREATE TABLE `daily_totals` (
	`day` text PRIMARY KEY NOT NULL,
	`opens` integer DEFAULT 0 NOT NULL,
	`browsers` integer DEFAULT 0 NOT NULL,
	`new_browsers` integer DEFAULT 0 NOT NULL,
	`small_screens` integer DEFAULT 0 NOT NULL,
	`wishlist_opens` integer DEFAULT 0 NOT NULL,
	`route_opens` integer DEFAULT 0 NOT NULL,
	`map_opens` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `room_presence` (
	`token` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`expiry` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `presence_expiry` ON `room_presence` (`expiry`);--> statement-breakpoint
CREATE INDEX `presence_room` ON `room_presence` (`room`);