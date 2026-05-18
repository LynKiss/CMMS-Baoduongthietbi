/**
 * Fix the ENUM for inventory_transactions.type column.
 *
 * Lý do:
 *   Mã nguồn cũ ghi giá trị 'ISSUE' khi xuất vật tư (bug trong work-orders.controller.js),
 *   nhưng hằng số INVENTORY_TRANSACTION_TYPE chỉ định nghĩa { RECEIPT, USAGE }.
 *   Tuỳ thời điểm DB được tạo, cột ENUM trong DB có thể đang là một trong các tập:
 *     ('RECEIPT')                   (chỉ có RECEIPT — model chưa sync USAGE)
 *     ('RECEIPT', 'ISSUE')          (DB tạo khi constants từng là { RECEIPT, ISSUE })
 *     ('RECEIPT', 'USAGE')          (DB đã đúng — sẽ không cần migrate gì)
 *
 * Migration này:
 *   1. Tạm mở rộng ENUM thành ('RECEIPT', 'USAGE', 'ISSUE') để dung nạp dữ liệu cũ.
 *   2. Chuyển toàn bộ hàng có type='ISSUE' sang 'USAGE' (đồng nhất với code hiện tại).
 *   3. Co ENUM về tập chuẩn ('RECEIPT', 'USAGE').
 *
 * Chạy:
 *   node migrations/fix-inventory-transaction-type-enum.js
 */

const sequelize = require("../src/config/database");

async function run() {
  try {
    await sequelize.authenticate();
    console.log("[migrate] Connected to database");

    console.log("[migrate] Step 1 — Mở rộng ENUM tạm thời...");
    await sequelize.query(
      "ALTER TABLE `inventory_transactions` MODIFY COLUMN `type` ENUM('RECEIPT','USAGE','ISSUE') NOT NULL"
    );

    console.log("[migrate] Step 2 — Chuyển ISSUE → USAGE...");
    const [, meta] = await sequelize.query(
      "UPDATE `inventory_transactions` SET `type` = 'USAGE' WHERE `type` = 'ISSUE'"
    );
    console.log(`[migrate] Đã cập nhật ${meta?.affectedRows ?? 0} hàng`);

    console.log("[migrate] Step 3 — Co ENUM về tập chuẩn ('RECEIPT','USAGE')...");
    await sequelize.query(
      "ALTER TABLE `inventory_transactions` MODIFY COLUMN `type` ENUM('RECEIPT','USAGE') NOT NULL"
    );

    console.log("[migrate] Hoàn tất.");
    await sequelize.close();
  } catch (err) {
    console.error("[migrate] FAILED:", err.message);
    await sequelize.close();
    process.exit(1);
  }
}

run();
