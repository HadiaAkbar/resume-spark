CREATE TABLE `resumeAnalyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`resumeSnippet` varchar(500) NOT NULL,
	`resumeText` text NOT NULL,
	`jobDescription` text,
	`feedbackJson` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `resumeAnalyses_id` PRIMARY KEY(`id`)
);
