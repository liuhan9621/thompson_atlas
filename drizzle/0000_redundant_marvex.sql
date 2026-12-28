CREATE TABLE `editors` (
	`email` text PRIMARY KEY NOT NULL,
	`granted` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`entry` text NOT NULL,
	`base` text NOT NULL,
	`payload` text NOT NULL,
	`submitter` text NOT NULL,
	`submitted` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`reviewer` text,
	`decision` integer,
	`reason` text
);
--> statement-breakpoint
CREATE INDEX `by_entry` ON `proposals` (`entry`,`status`,`decision`);--> statement-breakpoint
CREATE INDEX `by_submitter` ON `proposals` (`submitter`,`submitted`);