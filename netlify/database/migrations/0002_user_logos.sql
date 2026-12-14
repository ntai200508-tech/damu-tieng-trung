-- Logo người dùng tự tạo và áp dụng lên web, lưu theo tài khoản.
CREATE TABLE IF NOT EXISTS user_logos (user_id BIGINT PRIMARY KEY, species TEXT NOT NULL, stage BIGINT NOT NULL DEFAULT 3, bg TEXT NOT NULL DEFAULT '#ffe3d3', name TEXT NOT NULL DEFAULT '', updated_at BIGINT NOT NULL);
