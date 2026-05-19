const { Op } = require("sequelize");
const {
  sequelize,
  User,
  MasterData,
  Asset,
  Warranty,
  ChecklistTemplate,
  Schedule,
  Ticket,
  WorkOrder,
  WorkOrderLog,
  Supplier,
  Part,
  PurchaseInvoice,
  PurchaseInvoiceDetail,
  InventoryTransaction,
  PartUsage,
  Comment,
  Attachment,
  Notification,
  AuditLog,
} = require("../models");
const { DEMO_PREFIX, code, masterTypes, statuses } = require("./demo-data");

const like = `${DEMO_PREFIX}-%`;

const assertAtLeast = async (label, model, where, expected = 10) => {
  const count = await model.count({ where });
  if (count < expected) throw new Error(`${label}: cần ít nhất ${expected} dòng, hiện có ${count}`);
  return count;
};

const assertPresent = async (label, model, where) => {
  const found = await model.findOne({ where });
  if (!found) throw new Error(`${label}: thiếu bản ghi demo cần kiểm tra`);
};

const assertDemoInvoiceDetails = async () => {
  const count = await PurchaseInvoiceDetail.count({
    include: [
      {
        model: PurchaseInvoice,
        as: "purchaseInvoice",
        required: true,
        where: { invoiceNumber: { [Op.like]: like } },
      },
    ],
  });
  if (count < 10) throw new Error(`Dòng hóa đơn nhập: cần ít nhất 10 dòng demo, hiện có ${count}`);
  return count;
};

const run = async () => {
  await sequelize.authenticate();

  const checks = [];
  checks.push(["Người dùng", await assertAtLeast("Người dùng", User, { email: { [Op.like]: "demo-%@cmms.local" } })]);
  checks.push(["Tài sản", await assertAtLeast("Tài sản", Asset, { assetCode: { [Op.like]: like } })]);
  checks.push(["Bảo hành", await assertAtLeast("Bảo hành", Warranty, { contractNumber: { [Op.like]: like } })]);
  checks.push(["Danh sách kiểm tra mẫu", await assertAtLeast("Danh sách kiểm tra mẫu", ChecklistTemplate, { name: { [Op.like]: `${DEMO_PREFIX} Danh sách kiểm tra%` } })]);
  checks.push(["Lịch bảo trì", await assertAtLeast("Lịch bảo trì", Schedule, { title: { [Op.like]: `${DEMO_PREFIX} Lịch bảo trì%` } })]);
  checks.push(["Phiếu sự cố", await assertAtLeast("Phiếu sự cố", Ticket, { ticketCode: { [Op.like]: like } })]);
  checks.push(["Lệnh công việc", await assertAtLeast("Lệnh công việc", WorkOrder, { workOrderCode: { [Op.like]: like } })]);
  checks.push(["Nhật ký lệnh", await assertAtLeast("Nhật ký lệnh", WorkOrderLog, { description: { [Op.like]: `${DEMO_PREFIX} nhật ký%` } })]);
  checks.push(["Nhà cung cấp", await assertAtLeast("Nhà cung cấp", Supplier, { supplierCode: { [Op.like]: like } })]);
  checks.push(["Vật tư", await assertAtLeast("Vật tư", Part, { partCode: { [Op.like]: like } })]);
  checks.push(["Hóa đơn nhập", await assertAtLeast("Hóa đơn nhập", PurchaseInvoice, { invoiceNumber: { [Op.like]: like } })]);
  checks.push(["Dòng hóa đơn nhập", await assertDemoInvoiceDetails()]);
  checks.push(["Giao dịch kho", await assertAtLeast("Giao dịch kho", InventoryTransaction, { remarks: { [Op.like]: `${DEMO_PREFIX} giao dịch%` } }, 20)]);
  checks.push(["Xuất vật tư theo lệnh", await assertAtLeast("Xuất vật tư theo lệnh", PartUsage, { notes: { [Op.like]: `${DEMO_PREFIX} sử dụng vật tư%` } })]);
  checks.push(["Bình luận", await assertAtLeast("Bình luận", Comment, { content: { [Op.like]: `${DEMO_PREFIX} bình luận%` } })]);
  checks.push(["Tệp đính kèm", await assertAtLeast("Tệp đính kèm", Attachment, { fileName: { [Op.like]: `${DEMO_PREFIX.toLowerCase()}-attachment%` } })]);
  checks.push(["Thông báo", await assertAtLeast("Thông báo", Notification, { title: { [Op.like]: `${DEMO_PREFIX} thông báo%` } })]);
  checks.push(["Nhật ký kiểm toán", await assertAtLeast("Nhật ký kiểm toán", AuditLog, { action: { [Op.like]: `${DEMO_PREFIX}_SEEDED_%` } })]);

  for (const type of masterTypes) {
    checks.push([`Dữ liệu master ${type}`, await assertAtLeast(`Dữ liệu master ${type}`, MasterData, { type, code: { [Op.like]: like } })]);
  }

  for (const status of statuses.tickets) {
    await assertPresent(`Trạng thái phiếu sự cố ${status}`, Ticket, { ticketCode: { [Op.like]: like }, status });
  }
  for (const status of statuses.workOrders) {
    await assertPresent(`Trạng thái lệnh công việc ${status}`, WorkOrder, { workOrderCode: { [Op.like]: like }, status });
  }
  for (const status of statuses.invoice) {
    await assertPresent(`Trạng thái hóa đơn nhập ${status}`, PurchaseInvoice, { invoiceNumber: { [Op.like]: like }, status });
  }

  const cmWorkOrders = await WorkOrder.count({ where: { workOrderCode: { [Op.like]: like }, type: "CM", ticketId: { [Op.ne]: null } } });
  const pmWorkOrders = await WorkOrder.count({ where: { workOrderCode: { [Op.like]: like }, type: "PM", scheduleId: { [Op.ne]: null } } });
  if (cmWorkOrders < 5) throw new Error(`Lệnh CM có phiếu sự cố: cần ít nhất 5, hiện có ${cmWorkOrders}`);
  if (pmWorkOrders < 5) throw new Error(`Lệnh PM có lịch bảo trì: cần ít nhất 5, hiện có ${pmWorkOrders}`);

  await assertPresent("Quan hệ tài sản - phiếu - lệnh", WorkOrder, { workOrderCode: code("WO", 1), ticketId: { [Op.ne]: null }, assetId: { [Op.ne]: null } });
  await assertPresent("Quan hệ lịch bảo trì - lệnh", WorkOrder, { workOrderCode: code("WO", 6), scheduleId: { [Op.ne]: null } });
  await assertPresent("Quan hệ nhà cung cấp - vật tư", Part, { partCode: code("PRT", 1), supplierId: { [Op.ne]: null } });
  await assertPresent("Quan hệ nhà cung cấp - hóa đơn", PurchaseInvoice, { invoiceNumber: code("PI", 1), supplierId: { [Op.ne]: null } });

  console.table(checks.map(([label, count]) => ({ hang_muc: label, so_luong: count })));
  console.log("Kiểm tra dữ liệu mẫu đã pass.");
};

if (require.main === module) {
  run()
    .then(async () => {
      await sequelize.close();
    })
    .catch(async (error) => {
      console.error("Kiểm tra dữ liệu mẫu thất bại:", error);
      await sequelize.close();
      process.exit(1);
    });
}

module.exports = { run };
