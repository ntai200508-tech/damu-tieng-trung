# Hướng dẫn triển khai damu lên Netlify (bản mới — database Netlify tự cấp)

Gói này là damu HOÀN CHỈNH cho nhiều người dùng: giao diện (thư mục
`public/`) + máy chủ API (Netlify Function tại `/actions`) + cơ sở dữ
liệu **Netlify Database** (Postgres do chính Netlify quản, chạy trên hạ
tầng Neon). Tài khoản, thú, cá, tiến độ học, bộ từ vựng của mỗi người
dùng lưu riêng trong cơ sở dữ liệu — không phải bản tĩnh mất dữ liệu.

**Khác bản cũ:** bản cũ rơi về file SQLite `./data/damu.db` (Netlify
Functions không ghi được file) hoặc bắt tạo tài khoản Turso. Bản này
KHÔNG cần Turso, KHÔNG cần điền biến môi trường nào: chỉ cần gói
`@netlify/database` nằm trong `package.json` (đã có sẵn trong gói) là
Netlify **tự tạo database khi deploy** và **tự bơm biến
`NETLIFY_DB_URL`** cho Function. Bảng dữ liệu cũng tự tạo ở lần chạy
đầu tiên, không cần chạy SQL tay.

Địa chỉ web: **https://damu-tieng-trung.netlify.app**
Đăng nhập Google đã gắn sẵn Client ID
`32022309921-a3osqntfl7q1ldss2fr8b91n68aa7u7t.apps.googleusercontent.com`
(không cần Client secret ở bất cứ đâu).

## Bước 1 — Deploy lại gói mới lên site đã có

Site `damu-tieng-trung` đã tồn tại trên Netlify của bạn, chỉ cần đăng
bản mới đè lên:

1. Giải nén file **damu-netlify.zip** mới này.
2. Vào https://app.netlify.com → mở site **damu-tieng-trung** →
   **Deploys**.
3. Kéo CẢ THƯ MỤC đã giải nén (thư mục chứa `netlify.toml`,
   `package.json`, `public/`, `netlify/`) vào ô
   **"Drag and drop your site output folder here"** ở cuối trang
   Deploys.
4. Đợi deploy chuyển sang trạng thái **Published**. Trong lần deploy
   này Netlify thấy gói `@netlify/database` nên tự cấp database cho
   site.

## Bước 2 — Kiểm tra biến database đã được Netlify tự cấp

1. Vào **Site settings → Environment variables** (mục
   "Keys and secrets" trước đây trống).
2. Phải thấy biến **`NETLIFY_DB_URL`** do Netlify tự thêm — bạn KHÔNG
   phải gõ gì vào đây cả. Nếu trước đây bạn từng thêm
   `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` thì xóa đi cũng được,
   bản mới không dùng nữa.
3. Nếu chưa thấy `NETLIFY_DB_URL`: vào **Deploys → Trigger deploy →
   Deploy site** một lần nữa để Netlify cấp database, rồi kiểm tra lại.
4. **Nếu trước đây bạn từng TỰ THÊM biến `NETLIFY_DB_URL` bằng cách dán
   connection string copy từ mục Database:** bản này đã sửa để Function
   tự nối đúng cách (qua client của `@netlify/database`, tự chuyển
   sang kết nối pooled + thử lại khi database đang "ngủ"), nên KHÔNG
   cần dán lại gì nữa. Tốt nhất là XÓA biến tự thêm đó đi để Netlify
   dùng biến hệ thống của database đã nối với site — tránh hai biến
   trùng tên đè nhau.
5. Lỗi cũ "Connection terminated due to connection timeout" và
   database có 0 bảng: nguyên nhân là Function cũ nối TCP trực tiếp
   vào endpoint thường của Neon trong lúc database đang ngủ. Bản này
   nối qua client chính thức của Netlify Database nên đăng ký đầu
   tiên sẽ tự tạo đủ 12 bảng — không cần chạy SQL tay.

Lưu ý nhỏ: Netlify Database tính vào credits của gói Netlify (gói Free
có sẵn credits hằng tháng) — dùng cá nhân/lớp học nhỏ thì rất nhẹ,
không cần mua thêm gì.

## Bước 3 — Thêm địa chỉ Netlify vào Google Cloud (để nút Gmail chạy)

Nút đăng nhập Gmail chỉ chạy trên địa chỉ đã khai trong Google Cloud.
Địa chỉ cũ khai cho Cloudflare (pages.dev) không dùng được cho địa chỉ
Netlify — phải thêm dòng mới:

1. Vào https://console.cloud.google.com → **APIs & Services →
   Credentials → OAuth client ID "damu web"**.
2. Mục **Authorized JavaScript origins → Add URI**, thêm đúng dòng:

```
https://damu-tieng-trung.netlify.app
```

(có `https://`, KHÔNG có dấu `/` ở cuối, giữ nguyên dòng pages.dev cũ
cũng được). Bấm **Save**, đợi vài phút rồi thử lại nút Google.

## Bước 4 — Kiểm tra

1. Mở https://damu-tieng-trung.netlify.app
2. Tạo một tài khoản thử → chọn thú → nhận cá đăng nhập (+3).
3. Tải lại trang, đăng nhập lại: thú và cá vẫn còn = dữ liệu đã lưu
   thật vào Netlify Database.
4. Bấm nút **Đăng nhập bằng Google**, chọn tài khoản Google — trùng
   email với tài khoản mật khẩu thì tự liên kết, giữ nguyên thú/cá.

## Cấu trúc gói

- `public/` — giao diện damu (đã build sẵn).
- `netlify/functions/actions.mjs` — máy chủ API (route `/actions`),
  nói chuyện với Netlify Database (Postgres) qua biến `NETLIFY_DB_URL`
  Netlify tự cấp.
- `netlify.toml` — cấu hình publish + functions cho Netlify.
- `package.json` — khai thư viện `@netlify/database` (sự có mặt của nó
  kích hoạt Netlify cấp database) và `pg` (driver Postgres).
