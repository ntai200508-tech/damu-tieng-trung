# damu — học tiếng Trung cùng thú chibi (bản đăng Netlify qua GitHub)

Kho này chứa toàn bộ web damu để Netlify tự build/deploy mỗi khi mã
được đẩy lên GitHub:

- `public/` — giao diện web (đã build sẵn, Netlify chỉ việc publish).
- `netlify/functions/actions.mjs` — API chạy trên Netlify Functions
  (đăng ký/đăng nhập, thú, cá, flashcard, từ điển, bộ từ vựng).
- `netlify/database/migrations/` — schema Postgres, Netlify tự áp
  khi build; Function cũng tự kiểm tra/tạo bảng ở request đầu tiên.
- `netlify.toml` — cấu hình build: publish `public`, thư mục
  functions `netlify/functions`, bundler `esbuild`. Không cần lệnh
  build riêng (trang tĩnh + Functions); Netlify tự cài các gói trong
  `package.json` khi build.
- `package.json` — phụ thuộc của Functions: `@netlify/database`
  (bắt buộc phải có — thấy gói này Netlify mới tự cấp database) và
  `pg`.

## Biến môi trường

**Không có biến nào phải tự đặt, và repo này không chứa mã bí mật
hay connection string nào.**

| Biến | Ai cấp | Ghi chú |
| --- | --- | --- |
| `NETLIFY_DB_URL` | Netlify tự cấp khi site có Netlify Database | Function tự đọc qua `@netlify/database`. ĐỪNG tự thêm biến này bằng cách dán connection string — biến tự thêm sẽ đè biến hệ thống. |
| `LIBRETRANSLATE_URL` | Tùy chọn, tự đặt nếu có | Chỉ để dịch nghĩa từ điển qua LibreTranslate tự host; không có cũng chạy. |

Đăng nhập Google dùng OAuth Client ID công khai đã gắn sẵn trong
code (Client ID không phải bí mật; không có Client secret ở đâu cả).

## Cách 1 (nên dùng) — nối repo vào site Netlify ĐÃ CÓ

Giữ nguyên địa chỉ **damu-tieng-trung.netlify.app** và database đã
nối sẵn:

1. Tạo repo trên GitHub (xem mục dưới) và đẩy toàn bộ thư mục này lên.
2. Vào https://app.netlify.com → site **damu-tieng-trung** →
   **Site settings → Build & deploy → Continuous deployment →
   Link repository** → chọn GitHub → chọn repo damu vừa tạo.
3. Netlify tự build & deploy ngay lần đầu; từ đó mỗi lần đẩy code
   lên GitHub là web tự cập nhật. Cấu hình build lấy từ
   `netlify.toml` nên không phải điền gì thêm.
4. Database: site đã có Netlify Database nên `NETLIFY_DB_URL` được
   Netlify tự bơm cho Functions. Nếu trước đây bạn từng tự thêm biến
   `NETLIFY_DB_URL` bằng cách dán tay, hãy xóa biến tự thêm đó để
   Netlify dùng biến hệ thống.

## Cách 2 — tạo site Netlify mới từ repo

1. https://app.netlify.com → **Add new site → Import an existing
   project** → GitHub → chọn repo damu.
2. Màn hình build: Netlify tự đọc `netlify.toml` (publish `public`,
   functions `netlify/functions`) → bấm **Deploy site**.
3. Database được cấp tự động vì `@netlify/database` có trong
   `package.json`: sau khi deploy, vào mục **Database** của site sẽ
   thấy database production; bảng tự tạo ở lần đăng ký đầu tiên
   (migration trong `netlify/database/migrations/` cũng được áp khi
   build).
4. Lưu ý: site mới sẽ có địa chỉ khác. Muốn nút đăng nhập Gmail chạy
   trên địa chỉ mới thì vào Google Cloud Console → dự án
   **damu tieng trung** → **APIs & Services → Credentials** → OAuth
   client của damu → **Authorized JavaScript origins → Add URI** →
   thêm địa chỉ site mới (giữ nguyên các dòng cũ).

## Tạo repo GitHub và đẩy code lên

1. Vào https://github.com → nút **+** → **New repository** → đặt tên
   `damu` → **Create repository** (để Public hay Private đều được).
2. Cách dễ nhất không cần cài git: trong repo vừa tạo bấm
   **uploading an existing file**, kéo toàn bộ các file/thư mục của
   gói này vào (trừ file zip), rồi **Commit changes**.
   Nếu máy có git:
   `git init && git add . && git commit -m "damu" && git branch -M main && git remote add origin https://github.com/<tên-bạn>/damu.git && git push -u origin main`
3. Quay lại Netlify làm theo Cách 1 hoặc Cách 2 ở trên.
