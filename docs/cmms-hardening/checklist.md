# Danh sách kiểm tra gia cố CMMS

## P0

- [x] Khóa quyền theo phạm vi dữ liệu cho phiếu sự cố và lệnh công việc.
- [x] Người dùng thường chỉ xem được chi tiết phiếu sự cố do mình tạo.
- [x] Trang sự cố frontend không gọi `/users` đối với tài khoản không phải quản trị viên.
- [x] Tắt đăng ký public mặc định.
- [x] Bổ sung ràng buộc JWT/CORS cho môi trường production.
- [x] Mở rộng vòng đời lệnh công việc với API nghiệm thu và đóng lệnh.
- [x] Đồng bộ trạng thái phiếu sự cố từ lệnh công việc CM.
- [x] Nhập kho trực tiếp dùng giao dịch DB và giá vốn bình quân gia quyền.
- [x] Xác nhận hóa đơn nhập dùng giao dịch DB và ghi giao dịch kho.

## P1

- [x] Chống sinh trùng lệnh công việc từ lịch bảo trì định kỳ.
- [x] Tính kỳ đến hạn tiếp theo cho lịch bảo trì.
- [x] Ghi audit log cho vật tư, nhà cung cấp, lịch bảo trì, người dùng và hóa đơn nhập.
- [x] API dữ liệu master cơ bản cho vị trí, phòng ban, nhóm tài sản và trung tâm chi phí.
- [x] Bổ sung taxonomy hư hỏng trên lệnh công việc.
- [x] Báo cáo có filter thời gian, tài sản và kỹ thuật viên.
- [x] Upload tệp đính kèm cơ bản bằng base64, có giới hạn mime và dung lượng.
- [ ] Tách đầy đủ Đơn mua hàng -> Phiếu nhận hàng -> Hóa đơn nhập. Hạng mục lộ trình, chưa triển khai trong bản này.

## P2

- [x] Middleware validation nội bộ cho các route quan trọng.
- [x] Xóa mềm/archive cho tài sản, vật tư, nhà cung cấp và người dùng.
- [x] Helper sinh mã chứng từ theo tháng.
- [x] Menu và thao tác frontend theo vai trò.
- [x] Xóa shell console cũ không còn dùng.
- [x] Test backend bằng `node:test` cho các luật nghiệp vụ lõi.
- [x] Build frontend không phụ thuộc Google Fonts remote.
- [x] Seed dữ liệu mẫu có thể chạy lặp lại với 10 dòng cho mọi model Sequelize.
- [x] Lệnh kiểm tra seed dạng read-only kiểm tra số lượng demo, trạng thái vòng đời và quan hệ chính.
- [x] Smoke API read-only theo 3 vai trò admin, kỹ thuật viên và người yêu cầu.
- [x] Báo cáo bàn giao tiếng Việt cho nộp/demo.
- [ ] Chuẩn hóa migration bằng Sequelize CLI/Umzug. Hạng mục lộ trình, hiện vẫn dùng script migration rời.
- [ ] OpenAPI/Swagger. Hạng mục lộ trình.

## Danh sách kiểm tra nhanh thủ công

- [x] Dữ liệu mẫu đã có tài khoản quản trị viên, kỹ thuật viên và người yêu cầu.
- [x] Lệnh kiểm tra seed xác nhận 10 phiếu sự cố, 10 lệnh công việc, đủ trạng thái phiếu/lệnh và đủ quan hệ CM/PM.
- [x] Lệnh kiểm tra seed xác nhận 10 vật tư, 10 nhà cung cấp, 10 hóa đơn nhập, 10 dòng hóa đơn và 20 giao dịch kho.
- [x] Lệnh kiểm tra seed xác nhận 10 tài sản, bảo hành, danh sách kiểm tra, lịch bảo trì, nhật ký, bình luận, tệp đính kèm, thông báo và nhật ký kiểm toán.
- [x] Smoke API xác nhận khóa quyền theo dữ liệu cho requester và technician.
- [x] Smoke API xác nhận báo cáo, vật tư và hóa đơn nhập demo trả dữ liệu hợp lệ.
- [ ] Kiểm thử nhanh trên trình duyệt: quản trị viên đăng nhập, tạo tài sản, tạo phiếu sự cố, phân công kỹ thuật viên.
- [ ] Kiểm thử nhanh trên trình duyệt: người dùng đăng nhập, tạo phiếu và chỉ xem phiếu của mình.
- [ ] Kiểm thử nhanh trên trình duyệt: kỹ thuật viên đăng nhập, chỉ xem/thao tác lệnh được giao.
- [ ] Kiểm thử nhanh trên trình duyệt: bắt đầu -> hoàn tất -> nghiệm thu -> đóng lệnh CM và kiểm tra đồng bộ phiếu sự cố.
- [ ] Kiểm thử nhanh trên trình duyệt: nhập kho trực tiếp và kiểm tra giá bình quân gia quyền.
- [ ] Kiểm thử nhanh trên trình duyệt: tạo/xác nhận hóa đơn nhập và kiểm tra tồn kho/giao dịch kho.
- [ ] Kiểm thử nhanh trên trình duyệt: sinh lệnh PM và kiểm tra chống trùng kỳ, cập nhật kỳ tiếp theo.
- [ ] Kiểm thử nhanh trên trình duyệt: xem báo cáo với filter `from`, `to`, `assetId`, `technicianId`.

## Dữ liệu mẫu

- [x] `npm run seed:demo` đã chạy thành công trên DB dev local.
- [x] `npm run seed:check` đã pass trên DB dev local.
- [x] `npm run smoke:api` đã pass 14 bước trên backend local.
- [x] Mật khẩu mẫu đã ghi trong `README.md`.

## Khoảng trống nghiệp vụ sau rà soát dữ liệu mẫu

- [x] P0 ở mức rà soát code: chưa có khoảng trống P0 rõ ràng sau kiểm tra dữ liệu mẫu.
- [ ] P0 ở mức trình duyệt: vẫn cần kiểm thử nhanh bằng phiên đăng nhập thật để xác nhận khóa quyền theo dữ liệu.
- [ ] P1 tách mua hàng còn là lộ trình: Đơn mua hàng -> Phiếu nhận hàng -> Hóa đơn nhập.
- [ ] P1 chính sách quét virus/vòng đời object storage cho attachment còn là lộ trình.
- [ ] P1 enforce dữ liệu master mới ở mức một phần vì vẫn giữ trường text tự do để tương thích.
- [ ] P2 OpenAPI/Swagger còn là lộ trình.
- [ ] P2 Umzug/Sequelize CLI migration framework còn là lộ trình.
- [ ] P2 seed môi trường staging và công cụ khôi phục còn là lộ trình.
