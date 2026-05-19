# Ghi chú gia cố CMMS

Thư mục này theo dõi các hạng mục gia cố P0-P2 của hệ thống CMMS.

Báo cáo bàn giao cuối cùng nằm tại `FINAL-REPORT.md`.

Trọng tâm triển khai là an toàn dữ liệu trước:

- Khóa quyền theo phạm vi dữ liệu cho phiếu sự cố và lệnh công việc.
- Chuẩn hóa vòng đời lệnh công việc và đồng bộ trạng thái phiếu sự cố.
- Nhập kho và xác nhận hóa đơn nhập bằng giao dịch cơ sở dữ liệu.
- Ghi nhật ký kiểm toán cho các nghiệp vụ quan trọng.
- Giao diện theo vai trò và build được khi không phụ thuộc Google Fonts từ mạng.

Nghiệp vụ tách riêng Đơn mua hàng -> Phiếu nhận hàng -> Hóa đơn nhập vẫn là hạng mục lộ trình. Bản hiện tại ưu tiên gia cố luồng hóa đơn nhập đang có.

## Dữ liệu mẫu

Backend có bộ dữ liệu mẫu chạy riêng cho môi trường cục bộ/phát triển:

```bash
cd backend
node migrations/add-hardening-master-data.js
node migrations/hardening-work-order-fields.js
npm run seed:demo
npm run seed:check
npm run smoke:api
```

Dữ liệu mẫu dùng tiền tố `DEMO-`, có thể chạy lại nhiều lần mà không reset dữ liệu thật.

Mật khẩu đăng nhập mẫu: `Demo@123`

Tài khoản hay dùng:

- `demo-admin-01@cmms.local` / `Demo@123`
- `demo-admin-02@cmms.local` / `Demo@123`
- `demo-technician-03@cmms.local` / `Demo@123`
- `demo-technician-04@cmms.local` / `Demo@123`
- `demo-user-07@cmms.local` / `Demo@123`
- `demo-user-08@cmms.local` / `Demo@123`

Bộ seed tạo 10 dòng cho từng model nghiệp vụ chính và 10 dòng cho mỗi loại dữ liệu master. Giao dịch kho có 10 dòng nhập và 10 dòng xuất để kiểm tra tồn kho và báo cáo.

## Khoảng trống nghiệp vụ sau rà soát

P0 hiện chưa có khoảng trống rõ ràng ở mức rà soát code và kiểm tra dữ liệu mẫu. Phần cần xác nhận thêm là smoke test trên trình duyệt với phiên đăng nhập thật của quản trị viên, kỹ thuật viên và người yêu cầu.

Các hạng mục P1/P2 còn lại theo lộ trình:

- Mua hàng vẫn đang gia cố theo hướng hóa đơn nhập trước; chưa tách đầy đủ Đơn mua hàng -> Phiếu nhận hàng -> Hóa đơn nhập.
- Tệp đính kèm đã có kiểm tra mime/size nhưng chưa có quét virus và chính sách lưu trữ object storage.
- Dữ liệu master đã có API cơ bản, nhưng một số trường tài sản dạng text tự do vẫn được giữ để tương thích dữ liệu cũ.
- Chưa có OpenAPI/Swagger và chưa chuẩn hóa migration bằng Umzug/Sequelize CLI.
- Seed dữ liệu mẫu chỉ dùng cho môi trường cục bộ/phát triển; chưa có seed môi trường staging và cơ chế khôi phục riêng.
