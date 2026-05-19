# Chạy CMMS bằng Docker

Tài liệu này dùng để chạy nhanh 3 phần chính: MySQL, backend và frontend.

## Yêu cầu

- Docker Desktop hoặc Docker Engine có hỗ trợ Docker Compose v2.
- Port máy local còn trống:
  - Frontend: `3000`
  - Backend API: `4000`
  - MySQL host port: `3307`

## Chạy hệ thống

Build và chạy MySQL, backend, frontend. Service seed sẽ tự chạy một lần sau khi backend healthy để bơm dữ liệu mẫu:

```bash
docker compose up --build
```

Mở trình duyệt:

- Frontend: `http://localhost:3000`
- Backend health: `http://localhost:4000/api/health`

## Seed dữ liệu mẫu

Seed đã chạy tự động khi dùng `docker compose up --build`. Nếu cần chạy lại thủ công:

```bash
docker compose run --rm seed
```

Seed này idempotent, chạy lại không nhân bản dữ liệu demo.

Tài khoản demo:

- `demo-admin-01@cmms.local` / `Demo@123`
- `demo-technician-03@cmms.local` / `Demo@123`
- `demo-user-07@cmms.local` / `Demo@123`

Tài khoản admin mặc định:

- `admin@cmms.local` / `Admin@123`

## Kiểm tra API smoke trong container backend

```bash
docker compose exec backend npm run smoke:api
```

Nếu chạy smoke từ máy host:

```bash
cd backend
npm run smoke:api
```

## Dừng hệ thống

Dừng container nhưng giữ dữ liệu:

```bash
docker compose down
```

Dừng và xóa luôn volume MySQL/upload:

```bash
docker compose down -v
```

## Chạy không seed

Nếu chỉ muốn chạy app, không chạy service seed:

```bash
docker compose up --build mysql backend frontend
```

## Ghi chú cấu hình

- Compose dùng MySQL container nội bộ với database `cmms`.
- Frontend build với `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api` để trình duyệt trên máy host gọi backend được.
- Backend chạy `NODE_ENV=production`, đã cấu hình `JWT_SECRET`, `CORS_ORIGINS` và tắt public register.
- Khi triển khai thật, đổi `JWT_SECRET`, mật khẩu MySQL và cấu hình CORS theo domain thật.
