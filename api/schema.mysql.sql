-- ArJen Plus - MySQL / MariaDB Schema for Hostinger Shared Hosting
-- Select your database (e.g. u390249810_arjen) in phpMyAdmin, then run this query in the SQL tab.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `uid` VARCHAR(128) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `photo_url` VARCHAR(512) NOT NULL DEFAULT '',
  `password_hash` VARCHAR(255) NOT NULL,
  `email_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `password_updated_at` BIGINT NOT NULL,
  `created_at` VARCHAR(64) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  `last_login_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`uid`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `totp_configs` (
  `uid` VARCHAR(128) NOT NULL,
  `enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `secret_mode` VARCHAR(32) NOT NULL,
  `secret_payload` TEXT NOT NULL,
  `backup_code_hashes` MEDIUMTEXT NOT NULL,
  `last_verified_step` BIGINT DEFAULT NULL,
  `enrolled_at` VARCHAR(64) NOT NULL,
  `last_verified_at` VARCHAR(64) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`uid`),
  CONSTRAINT `fk_totp_user` FOREIGN KEY (`uid`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `rate_key` VARCHAR(191) NOT NULL,
  `attempts` INT NOT NULL DEFAULT 0,
  `locked_until` BIGINT NOT NULL DEFAULT 0,
  `window_start` BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`rate_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `qr_presets` (
  `id` VARCHAR(128) NOT NULL,
  `owner_id` VARCHAR(128) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `type` VARCHAR(32) NOT NULL,
  `payload` TEXT NOT NULL,
  `fg_color` VARCHAR(16) NOT NULL,
  `bg_color` VARCHAR(16) NOT NULL,
  `include_logo` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`, `id`),
  KEY `idx_qr_presets_owner_created` (`owner_id`, `created_at`),
  CONSTRAINT `fk_qr_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `short_links` (
  `id` VARCHAR(128) NOT NULL,
  `owner_id` VARCHAR(128) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `original_url` TEXT NOT NULL,
  `short_url` TEXT NOT NULL,
  `slug` VARCHAR(64) NOT NULL,
  `provider` VARCHAR(32) NOT NULL,
  `clicks` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(64) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`, `id`),
  KEY `idx_short_links_owner_created` (`owner_id`, `created_at`),
  CONSTRAINT `fk_links_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `public_short_urls` (
  `id` VARCHAR(64) NOT NULL,
  `owner_id` VARCHAR(128) NOT NULL,
  `original_url` TEXT NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` VARCHAR(64) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_pub_short_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `signature_profiles` (
  `owner_id` VARCHAR(128) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `job_title` VARCHAR(120) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `contact_number` VARCHAR(64) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `company` VARCHAR(160) NOT NULL,
  `address` VARCHAR(300) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`),
  CONSTRAINT `fk_sig_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `employee_profiles` (
  `owner_id` VARCHAR(128) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `job_title` VARCHAR(120) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `company` VARCHAR(160) NOT NULL,
  `office_location` VARCHAR(300) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `mobile_phone` VARCHAR(64) NOT NULL,
  `work_phone` VARCHAR(64) NOT NULL,
  `website` VARCHAR(512) NOT NULL,
  `bio` TEXT NOT NULL,
  `linkedin_url` VARCHAR(512) NOT NULL,
  `facebook_url` VARCHAR(512) NOT NULL,
  `viber_number` VARCHAR(64) NOT NULL,
  `whatsapp_number` VARCHAR(64) NOT NULL,
  `avatar_url` MEDIUMTEXT NOT NULL,
  `banner_url` MEDIUMTEXT NOT NULL,
  `banner_position` VARCHAR(32) NOT NULL,
  `banner_animation` VARCHAR(32) NOT NULL,
  `card_slug` VARCHAR(64) NOT NULL,
  `card_theme` VARCHAR(32) NOT NULL,
  `accent_color` VARCHAR(16) NOT NULL,
  `card_published` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`),
  CONSTRAINT `fk_emp_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `public_cards` (
  `id` VARCHAR(64) NOT NULL,
  `owner_id` VARCHAR(128) NOT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `full_name` VARCHAR(120) NOT NULL,
  `job_title` VARCHAR(120) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `company` VARCHAR(160) NOT NULL,
  `office_location` VARCHAR(300) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `mobile_phone` VARCHAR(64) NOT NULL,
  `work_phone` VARCHAR(64) NOT NULL,
  `website` VARCHAR(512) NOT NULL,
  `bio` TEXT NOT NULL,
  `linkedin_url` VARCHAR(512) NOT NULL,
  `facebook_url` VARCHAR(512) NOT NULL,
  `viber_number` VARCHAR(64) NOT NULL,
  `whatsapp_number` VARCHAR(64) NOT NULL,
  `avatar_url` MEDIUMTEXT NOT NULL,
  `banner_url` MEDIUMTEXT NOT NULL,
  `banner_position` VARCHAR(32) NOT NULL,
  `banner_animation` VARCHAR(32) NOT NULL,
  `card_theme` VARCHAR(32) NOT NULL,
  `accent_color` VARCHAR(16) NOT NULL,
  `created_at` VARCHAR(64) NOT NULL,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_card_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `suite_metrics` (
  `owner_id` VARCHAR(128) NOT NULL,
  `qr_generated` INT NOT NULL DEFAULT 0,
  `links_shortened` INT NOT NULL DEFAULT 0,
  `signatures_created` INT NOT NULL DEFAULT 0,
  `logos_downloaded` INT NOT NULL DEFAULT 0,
  `updated_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`),
  CONSTRAINT `fk_metrics_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activity_entries` (
  `id` VARCHAR(128) NOT NULL,
  `owner_id` VARCHAR(128) NOT NULL,
  `tool` VARCHAR(32) NOT NULL,
  `action` VARCHAR(160) NOT NULL,
  `detail` VARCHAR(240) NOT NULL,
  `created_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`owner_id`, `id`),
  KEY `idx_activity_owner_created` (`owner_id`, `created_at`),
  CONSTRAINT `fk_act_user` FOREIGN KEY (`owner_id`) REFERENCES `users` (`uid`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
