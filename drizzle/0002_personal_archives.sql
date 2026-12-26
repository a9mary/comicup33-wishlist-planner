CREATE TABLE `archive_errors` (
	`day` text PRIMARY KEY NOT NULL,
	`failures` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `personal_archives` (
	`token` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`contents` text NOT NULL,
	`items` integer NOT NULL,
	`created` text NOT NULL,
	`active` text NOT NULL,
	`saved` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `archive_history` (
	`token` text NOT NULL,
	`revision` integer NOT NULL,
	`contents` text NOT NULL,
	`items` integer NOT NULL,
	`day` text NOT NULL,
	`saved` integer NOT NULL,
	`major` integer NOT NULL,
	PRIMARY KEY(`token`, `revision`)
);
