ALTER TABLE `farm_records` MODIFY COLUMN `recordType` enum('batch','dailyLog','feedStock','expense','mortality','health','weightSample','sale','asset','expenseCategory') NOT NULL;
