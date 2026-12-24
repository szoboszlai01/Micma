-- ==========================================================================
-- Micma Karaoke — โครงสร้างฐานข้อมูลหลัก (MySQL 8 / MariaDB 10.6+)
-- รองรับ: ผู้ใช้ (user), แอดมิน (admin), เพลง (songs), ประวัติการร้อง, รายการโปรด
-- ==========================================================================

CREATE DATABASE IF NOT EXISTS micma_karaoke
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE micma_karaoke;

-- --------------------------------------------------------------------------
-- 1. ตาราง users — เก็บข้อมูลทั้งแอดมินและผู้ใช้ทั่วไป
-- หมายเหตุ: password_hash ต้องแฮชฝั่งเซิร์ฟเวอร์ด้วย bcrypt หรือ argon2 เท่านั้น
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  display_name  VARCHAR(100) NOT NULL,
  email         VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  avatar_url    VARCHAR(500) NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 2. ตาราง sessions — จัดการเซสชันล็อกอินฝั่งเซิร์ฟเวอร์ (เก็บเฉพาะ hash ของ token)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  DATETIME NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_user (user_id),
  INDEX idx_sessions_exp (expires_at),
  CONSTRAINT fk_sessions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 3. ตาราง songs — คลังเพลงที่แอดมินอัปโหลด
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS songs (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(180) NOT NULL,
  artist        VARCHAR(180) NOT NULL,
  category      VARCHAR(60) NOT NULL DEFAULT 'เพลงฮิต',
  cover_theme   ENUM('c1', 'c2', 'c3', 'c4', 'c5', 'c6') NOT NULL DEFAULT 'c1',
  cover_label   VARCHAR(100) NULL,
  cover_url     VARCHAR(500) NULL,
  audio_url     VARCHAR(500) NULL,
  audio_mime    VARCHAR(100) NULL,
  audio_size    BIGINT UNSIGNED NOT NULL DEFAULT 0,
  duration_sec  INT UNSIGNED NOT NULL DEFAULT 0,
  lyrics_text   MEDIUMTEXT NULL,
  play_count    INT UNSIGNED NOT NULL DEFAULT 0,
  is_published  TINYINT(1) NOT NULL DEFAULT 1,
  uploaded_by   BIGINT UNSIGNED NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_songs_category (category),
  INDEX idx_songs_published (is_published),
  INDEX idx_songs_play_count (play_count),
  INDEX idx_songs_uploader (uploaded_by),
  FULLTEXT INDEX ft_songs_search (title, artist, lyrics_text),
  CONSTRAINT fk_songs_uploader
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 4. ตาราง singing_history — ประวัติการร้องและคะแนนของผู้ใช้
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS singing_history (
  id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id  BIGINT UNSIGNED NULL,
  song_id  BIGINT UNSIGNED NOT NULL,
  score    TINYINT UNSIGNED NULL CHECK (score BETWEEN 0 AND 100),
  stars    TINYINT UNSIGNED NULL CHECK (stars BETWEEN 1 AND 5),
  sung_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_history_user_time (user_id, sung_at),
  INDEX idx_history_song (song_id),
  CONSTRAINT fk_history_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_history_song
    FOREIGN KEY (song_id) REFERENCES songs(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- 5. ตาราง favorites — รายการเพลงโปรดของผู้ใช้
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS favorites (
  user_id    BIGINT UNSIGNED NOT NULL,
  song_id    BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, song_id),
  CONSTRAINT fk_favorites_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_favorites_song
    FOREIGN KEY (song_id) REFERENCES songs(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- หมายเหตุการสร้างบัญชีแอดมินคนแรก:
-- สร้างผ่านสคริปต์ seed ของฝั่ง Backend ที่แฮชรหัสผ่านด้วย bcrypt/argon2
-- ห้ามใส่รหัสผ่านแบบข้อความธรรมดา (plain text) ลงในไฟล์ SQL นี้
-- --------------------------------------------------------------------------
