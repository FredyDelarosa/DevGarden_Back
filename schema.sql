-- Script SQL para MySQL 8+
-- Proyecto: back_garden

CREATE DATABASE IF NOT EXISTS back_garden
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE back_garden;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  paypalSubscriptionId VARCHAR(255) NULL DEFAULT NULL,
  subscriptionStatus ENUM('active', 'inactive', 'cancelled', 'pending') NOT NULL DEFAULT 'inactive',
  subscriptionExpiresAt DATETIME NULL DEFAULT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_paypal_subscription_id (paypalSubscriptionId)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
