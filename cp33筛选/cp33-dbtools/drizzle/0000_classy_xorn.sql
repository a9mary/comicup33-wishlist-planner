CREATE TABLE `shared_lists` (
	`room` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`revision` integer NOT NULL,
	`contents` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `shared_lists_expiry` ON `shared_lists` (`expires`);