-- Hàng đợi ôn lại ở Cửa 1 sau phiên Cửa 2 sai từ 4/10 trở lên;
-- còn hàng đợi thì Cửa 2 khóa, ôn xong mới mở lại.
CREATE TABLE IF NOT EXISTS radical_door_state (user_id BIGINT PRIMARY KEY, queue TEXT NOT NULL DEFAULT '[]', updated_at BIGINT NOT NULL);
