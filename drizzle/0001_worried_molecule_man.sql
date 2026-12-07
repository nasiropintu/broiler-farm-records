CREATE TABLE `farm_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`recordType` enum('batch','dailyLog','feedStock','expense','mortality','health','weightSample','sale','asset') NOT NULL,
	`batchId` varchar(80),
	`recordDate` varchar(10),
	`data` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `farm_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `farm_records` ADD CONSTRAINT `farm_records_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `farm_records_owner_type_idx` ON `farm_records` (`ownerId`,`recordType`);--> statement-breakpoint
CREATE INDEX `farm_records_owner_batch_idx` ON `farm_records` (`ownerId`,`batchId`);