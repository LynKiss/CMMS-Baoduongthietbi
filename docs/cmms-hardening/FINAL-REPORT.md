# Báo cáo hoàn thiện CMMS

## 1. Mục tiêu hệ thống

CMMS là hệ thống quản lý bảo trì thiết bị nội bộ, tập trung vào các nghiệp vụ:

- Quản lý tài sản, vị trí, nhóm tài sản và thông tin bảo hành.
- Tiếp nhận phiếu sự cố từ người dùng.
- Phân công kỹ thuật viên và quản lý lệnh công việc CM/PM.
- Quản lý vật tư, tồn kho, giao dịch nhập/xuất và hóa đơn nhập.
- Theo dõi lịch bảo trì định kỳ, báo cáo downtime, chi phí, MTTR/MTBF.
- Kiểm soát quyền theo vai trò và theo dữ liệu thực tế.

## 2. Nghiệp vụ đã hoàn thiện

- P0 đã hoàn thiện ở mức code/test: khóa quyền dữ liệu, lifecycle ticket/work order, bảo mật register/JWT/CORS, transaction kho và hóa đơn nhập.
- P1 đã hoàn thiện các phần trọng tâm: lịch PM chống trùng, audit log mở rộng, master data cơ bản, taxonomy hư hỏng, filter báo cáo, upload attachment cơ bản.
- P2 đã hoàn thiện phần polish: validation nội bộ, soft delete/archive, mã chứng từ theo tháng, frontend theo role, seed demo, seed check và smoke API.
- Dữ liệu demo đã có 10 dòng cho từng model nghiệp vụ chính, đủ trạng thái phiếu sự cố/lệnh công việc/hóa đơn nhập.

## 3. Tài khoản demo

Mật khẩu chung: `Demo@123`

- Quản trị viên: `demo-admin-01@cmms.local`
- Quản trị viên phụ: `demo-admin-02@cmms.local`
- Kỹ thuật viên: `demo-technician-03@cmms.local`
- Kỹ thuật viên: `demo-technician-04@cmms.local`
- Người yêu cầu: `demo-user-07@cmms.local`
- Người yêu cầu: `demo-user-08@cmms.local`

## 4. Cách chạy kiểm tra

Chạy backend:

```bash
cd backend
npm run dev
```

Chuẩn bị và kiểm tra dữ liệu mẫu:

```bash
cd backend
node migrations/add-hardening-master-data.js
node migrations/hardening-work-order-fields.js
npm run seed:demo
npm run seed:check
npm run smoke:api
```

Kiểm tra backend:

```bash
cd backend
npm run check
npm test
```

Kiểm tra frontend:

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

Chạy bằng Docker:

```bash
docker compose up --build
```

Sau khi chạy Docker:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api/health`
- Seed demo tự chạy một lần thông qua service `seed`.

## 5. Kịch bản demo 5-10 phút

1. Đăng nhập quản trị viên, mở dashboard để xem tổng quan tài sản, lệnh công việc, chi phí và downtime.
2. Mở danh sách sự cố, xem phiếu demo và phân công kỹ thuật viên.
3. Mở lệnh công việc, kiểm tra lifecycle: mở, đang xử lý, hoàn tất, nghiệm thu, đóng.
4. Đăng nhập kỹ thuật viên, xác nhận chỉ thấy lệnh được giao.
5. Đăng nhập người yêu cầu, xác nhận chỉ thấy phiếu do mình tạo.
6. Mở vật tư, kiểm tra tồn kho và giao dịch nhập/xuất.
7. Mở hóa đơn nhập, kiểm tra hóa đơn có nhà cung cấp và dòng chi tiết.
8. Mở lịch bảo trì, kiểm tra lệnh PM và kỳ đến hạn.
9. Mở báo cáo với filter thời gian/tài sản/kỹ thuật viên.

## 6. Bằng chứng kiểm thử hiện tại

- `npm run seed:check`: pass, đủ dữ liệu demo cho từng phần.
- `npm run smoke:api`: pass 14 bước, kiểm tra 3 vai trò và các quan hệ nghiệp vụ chính.
- `npm test`: pass 7/7 test luật nghiệp vụ.
- `npm run lint`: pass không warning.
- `npx tsc --noEmit`: pass.
- `npm run build`: pass.

## 7. Hướng phát triển tiếp theo

Các mục dưới đây là lộ trình enterprise, không phải lỗi P0 của bản demo:

- Tách đầy đủ Đơn mua hàng -> Phiếu nhận hàng -> Hóa đơn nhập.
- OpenAPI/Swagger cho tài liệu API tự động.
- Chuẩn hóa migration bằng Umzug/Sequelize CLI.
- Quét virus và object storage policy cho attachment.
- Enforce master data triệt để hơn thay vì giữ một số trường text tự do để tương thích dữ liệu cũ.
- Seed staging và công cụ rollback dữ liệu demo.
