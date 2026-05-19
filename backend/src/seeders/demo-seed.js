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
const { DEMO_PASSWORD, DEMO_PREFIX, amount, code, date, email, masterTypes, pad, statuses } = require("./demo-data");

const assertNonProduction = () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Không chạy seed demo khi NODE_ENV=production");
  }
};

const findOrCreate = async (model, where, defaults, transaction) => {
  const row = await model.findOne({ where, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  const createValues = { ...defaults };
  for (const [key, value] of Object.entries(where)) {
    if (typeof key === "string" && !key.startsWith("$") && value !== null && typeof value !== "object") {
      createValues[key] = value;
    }
  }
  const created = await model.create(createValues, { transaction });
  return created;
};

const findOrCreateByTextField = async (model, fieldName, oldValue, newValue, defaults, transaction) => {
  const oldValues = Array.isArray(oldValue) ? oldValue : [oldValue];
  const row = await model.findOne({ where: { [fieldName]: { [Op.in]: [...oldValues, newValue] } }, transaction });
  if (row) {
    await row.update({ [fieldName]: newValue, ...defaults }, { transaction });
    return row;
  }
  return model.create({ [fieldName]: newValue, ...defaults }, { transaction });
};

const findWorkOrderLog = async (workOrderId, index, defaults, transaction) => {
  const beforeImageUrl = `/uploads/demo-before-${pad(index)}.jpg`;
  const row = await WorkOrderLog.findOne({ where: { workOrderId, beforeImageUrl }, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  return WorkOrderLog.create({ workOrderId, beforeImageUrl, ...defaults }, { transaction });
};

const findInventoryTransaction = async ({ partId, type, transactedAt, defaults, transaction }) => {
  const row = await InventoryTransaction.findOne({ where: { partId, type, transactedAt }, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  return InventoryTransaction.create({ partId, type, transactedAt, ...defaults }, { transaction });
};

const findComment = async ({ ticketId, userId, defaults, transaction }) => {
  const row = await Comment.findOne({ where: { ticketId, userId }, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  return Comment.create({ ticketId, userId, ...defaults }, { transaction });
};

const findNotification = async ({ recipientId, entityId, sentAt, defaults, transaction }) => {
  const row = await Notification.findOne({ where: { recipientId, entityId, sentAt }, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  return Notification.create({ recipientId, entityId, sentAt, ...defaults }, { transaction });
};

const findOrCreateMasterData = async (type, index, defaults, transaction) => {
  const masterDataCode = code(type, index);
  const row = await MasterData.findOne({ where: { type, code: masterDataCode }, transaction });
  if (row) {
    await row.update(defaults, { transaction });
    return row;
  }
  return MasterData.create({ type, code: masterDataCode, ...defaults }, { transaction });
};

const masterTypeLabel = (type) => {
  const labels = {
    LOCATION: "Vị trí",
    DEPARTMENT: "Phòng ban",
    ASSET_CATEGORY: "Nhóm tài sản",
    COST_CENTER: "Trung tâm chi phí",
  };
  return labels[type] || type;
};

const seedUsers = async (transaction) => {
  const specs = [
    { role: "ADMIN", name: "Quản trị viên mẫu", jobTitle: "Quản lý hệ thống CMMS" },
    { role: "ADMIN", name: "Điều phối bảo trì mẫu", jobTitle: "Điều phối kế hoạch bảo trì" },
    { role: "TECHNICIAN", name: "Kỹ thuật viên cơ khí 01", jobTitle: "Kỹ thuật viên cơ khí" },
    { role: "TECHNICIAN", name: "Kỹ thuật viên điện 02", jobTitle: "Kỹ thuật viên điện" },
    { role: "TECHNICIAN", name: "Kỹ thuật viên tiện ích 03", jobTitle: "Kỹ thuật viên tiện ích" },
    { role: "TECHNICIAN", name: "Kỹ thuật viên tự động hóa 04", jobTitle: "Kỹ thuật viên tự động hóa" },
    { role: "USER", name: "Người yêu cầu sản xuất 01", jobTitle: "Nhân viên vận hành sản xuất" },
    { role: "USER", name: "Người yêu cầu chuyền 02", jobTitle: "Tổ trưởng chuyền" },
    { role: "USER", name: "Người yêu cầu kho 03", jobTitle: "Nhân viên kho" },
    { role: "USER", name: "Người yêu cầu QA 04", jobTitle: "Nhân viên kiểm tra chất lượng" },
  ];

  const users = [];
  for (let i = 0; i < specs.length; i += 1) {
    const spec = specs[i];
    const roleSlug = spec.role.toLowerCase();
    users.push(
      await findOrCreate(
        User.scope("withPassword"),
        { email: email(roleSlug, i + 1) },
        {
          name: spec.name,
          passwordHash: DEMO_PASSWORD,
          role: spec.role,
          jobTitle: spec.jobTitle,
          phone: `0900${String(i + 1).padStart(6, "0")}`,
          isActive: true,
        },
        transaction
      )
    );
  }
  return users;
};

const seedMasterData = async (transaction) => {
  const records = {};
  for (const type of masterTypes) {
    records[type] = [];
    for (let i = 1; i <= 10; i += 1) {
      records[type].push(
        await findOrCreateMasterData(
          type,
          i,
          {
            name: `${masterTypeLabel(type)} mẫu ${i}`,
            description: `${masterTypeLabel(type)} dùng cho dữ liệu mẫu ${i}`,
            isActive: true,
          },
          transaction
        )
      );
    }
  }
  return records;
};

const seedAssets = async (masterData, transaction) => {
  const assets = [];
  for (let i = 1; i <= 10; i += 1) {
    assets.push(
      await findOrCreate(
        Asset,
          { assetCode: code("AST", i) },
          {
          name: `Tài sản mẫu ${i}`,
          serialNumber: code("SN", i),
          locationId: masterData.LOCATION[i - 1].id,
          departmentId: masterData.DEPARTMENT[i - 1].id,
          assetCategoryId: masterData.ASSET_CATEGORY[i - 1].id,
          costCenterId: masterData.COST_CENTER[i - 1].id,
          equipmentType: i % 2 === 0 ? "Bơm công nghiệp" : "Băng tải",
          location: `Khu vực nhà máy mẫu ${i}`,
          manufacturer: i % 2 === 0 ? "Cơ Khí Mẫu" : "Kỹ Thuật Mẫu",
          model: `MDL-${pad(i)}`,
          installedAt: date(i),
          status: i === 10 ? "IN_MAINTENANCE" : "ACTIVE",
          runHours: 1000 + i * 125,
          criticalityScore: (i % 5) + 1,
          replacementCost: 10000000 + i * 750000,
          notes: "Tài sản được tạo từ bộ dữ liệu mẫu",
        },
        transaction
      )
    );
  }
  return assets;
};

const seedSuppliersAndParts = async (transaction) => {
  const suppliers = [];
  const parts = [];

  for (let i = 1; i <= 10; i += 1) {
    suppliers.push(
      await findOrCreate(
        Supplier,
        { supplierCode: code("SUP", i) },
        {
          name: `Nhà cung cấp mẫu ${i}`,
          contactPerson: `Liên hệ mẫu ${i}`,
          email: `demo-supplier-${pad(i)}@cmms.local`,
          phone: `028${String(i).padStart(8, "0")}`,
          address: `${i} Đường Công Nghiệp Mẫu`,
          city: "Thành phố Hồ Chí Minh",
          country: "Việt Nam",
          taxId: code("TAX", i),
          bankAccount: code("BANK", i),
          paymentTerms: i % 2 === 0 ? "Net 30" : "Net 15",
          isActive: true,
          notes: "Nhà cung cấp được tạo từ bộ dữ liệu mẫu",
        },
        transaction
      )
    );
  }

  for (let i = 1; i <= 10; i += 1) {
    parts.push(
      await findOrCreate(
        Part,
        { partCode: code("PRT", i) },
        {
          name: `Vật tư dự phòng mẫu ${i}`,
          unit: i % 3 === 0 ? "bộ" : "cái",
          supplierId: suppliers[i - 1].id,
          stockOnHand: 50 + i * 5,
          reorderPoint: 10 + i,
          averageUnitCost: 100000 + i * 15000,
          location: `Ô kho mẫu ${pad(i)}`,
          isActive: true,
        },
        transaction
      )
    );
  }

  return { suppliers, parts };
};

const seedChecklistTemplates = async (transaction) => {
  const templates = [];
  for (let i = 1; i <= 10; i += 1) {
    templates.push(
      await findOrCreateByTextField(
        ChecklistTemplate,
        "name",
        [`${DEMO_PREFIX} Checklist ${pad(i)}`, `${DEMO_PREFIX} Checklist bảo trì ${pad(i)}`],
        `${DEMO_PREFIX} Danh sách kiểm tra bảo trì ${pad(i)}`,
        {
          description: `Danh sách kiểm tra bảo trì định kỳ mẫu ${i}`,
          items: [
            { key: "lockout", label: "Xác nhận cô lập năng lượng", required: true },
            { key: "inspect", label: "Kiểm tra tình trạng thiết bị", required: true },
            { key: "test_run", label: "Chạy thử sau bảo trì", required: i % 2 === 0 },
          ],
          isActive: true,
        },
        transaction
      )
    );
  }
  return templates;
};

const seedSchedules = async (assets, templates, transaction) => {
  const schedules = [];
  for (let i = 1; i <= 10; i += 1) {
    const meterBased = i % 3 === 0;
    schedules.push(
      await findOrCreateByTextField(
        Schedule,
        "title",
        `${DEMO_PREFIX} PM Schedule ${pad(i)}`,
        `${DEMO_PREFIX} Lịch bảo trì PM ${pad(i)}`,
        {
          assetId: assets[i - 1].id,
          checklistTemplateId: templates[i - 1].id,
          scheduleType: meterBased ? "METER_BASED" : "TIME_BASED",
          frequencyValue: meterBased ? 250 : i % 2 === 0 ? 1 : 2,
          frequencyUnit: meterBased ? "RUN_HOUR" : i % 2 === 0 ? "MONTH" : "WEEK",
          nextDueDate: meterBased ? null : date(10 + i),
          nextDueRunHours: meterBased ? 1500 + i * 100 : null,
          autoGenerateWorkOrder: true,
          isActive: true,
        },
        transaction
      )
    );
  }
  return schedules;
};

const seedTicketsAndWorkOrders = async ({ assets, schedules, users }, transaction) => {
  const admins = users.filter((user) => user.role === "ADMIN");
  const technicians = users.filter((user) => user.role === "TECHNICIAN");
  const requesters = users.filter((user) => user.role === "USER");
  const tickets = [];
  const workOrders = [];

  for (let i = 1; i <= 10; i += 1) {
    const ticketStatus = statuses.tickets[(i - 1) % statuses.tickets.length];
    const technician = technicians[(i - 1) % technicians.length];
    const requester = requesters[(i - 1) % requesters.length];
    tickets.push(
      await findOrCreate(
        Ticket,
        { ticketCode: code("TCK", i) },
        {
          assetId: assets[i - 1].id,
          requesterId: requester.id,
          assignedTechnicianId: ticketStatus === "OPEN" ? null : technician.id,
          title: `Phiếu sự cố mẫu ${i}`,
          description: `Yêu cầu bảo trì khắc phục mẫu ${i}`,
          priority: statuses.priorities[(i - 1) % statuses.priorities.length],
          status: ticketStatus,
          responseSlaMinutes: 240,
          resolutionSlaMinutes: 2880,
          respondedAt: ticketStatus === "OPEN" ? null : new Date(`2026-05-${pad(i)}T08:30:00Z`),
          resolvedAt: ["RESOLVED", "CLOSED"].includes(ticketStatus) ? new Date(`2026-05-${pad(i)}T16:30:00Z`) : null,
        },
        transaction
      )
    );
  }

  for (let i = 1; i <= 10; i += 1) {
    const status = statuses.workOrders[(i - 1) % statuses.workOrders.length];
    const isPm = i > 5;
    const startedAt = ["IN_PROGRESS", "COMPLETED", "VERIFIED", "CLOSED"].includes(status)
      ? new Date(`2026-05-${pad(i)}T09:00:00Z`)
      : null;
    const completedAt = ["COMPLETED", "VERIFIED", "CLOSED"].includes(status)
      ? new Date(`2026-05-${pad(i)}T13:00:00Z`)
      : null;
    workOrders.push(
      await findOrCreate(
        WorkOrder,
        { workOrderCode: code("WO", i) },
        {
          assetId: assets[i - 1].id,
          ticketId: isPm ? null : tickets[i - 1].id,
          scheduleId: isPm ? schedules[i - 6].id : null,
          technicianId: technicians[(i - 1) % technicians.length].id,
          type: isPm ? "PM" : "CM",
          status,
          title: `Lệnh ${isPm ? "bảo trì định kỳ" : "khắc phục sự cố"} mẫu ${i}`,
          description: `Lệnh công việc mẫu dùng để kiểm tra vòng đời và báo cáo ${i}`,
          startedAt,
          completedAt,
          verifiedAt: ["VERIFIED", "CLOSED"].includes(status) ? new Date(`2026-05-${pad(i)}T14:00:00Z`) : null,
          closedAt: status === "CLOSED" ? new Date(`2026-05-${pad(i)}T15:00:00Z`) : null,
          dueDate: isPm ? schedules[i - 6].nextDueDate : null,
          dueRunHours: isPm ? schedules[i - 6].nextDueRunHours : null,
          downtimeMinutes: isPm ? 0 : 30 + i * 10,
          laborCost: 250000 + i * 50000,
          partsCost: 150000 + i * 40000,
          totalCost: 400000 + i * 90000,
          resolutionSummary: completedAt ? `Tóm tắt xử lý mẫu ${i}` : null,
          failureMode: isPm ? null : ["Mòn bạc đạn", "Nhảy bảo vệ động cơ", "Rò rỉ", "Lỗi cảm biến"][i % 4],
          causeCode: isPm ? null : ["LUBRICATION", "ELECTRICAL", "SEAL", "CALIBRATION"][i % 4],
          remedyCode: isPm ? null : ["REPLACE", "RESET", "TIGHTEN", "RECALIBRATE"][i % 4],
          downtimeCategory: isPm ? null : i % 2 === 0 ? "PLANNED_STOP" : "UNPLANNED_STOP",
          severity: isPm ? null : statuses.priorities[(i - 1) % statuses.priorities.length],
          safetyImpact: !isPm && i % 4 === 0,
          checklistSnapshot: isPm ? { checklistTemplateId: schedules[i - 6].checklistTemplateId, seeded: true } : null,
        },
        transaction
      )
    );
  }

  return { admins, technicians, requesters, tickets, workOrders };
};

const seedTransactionalRecords = async ({ admins, technicians, requesters, tickets, workOrders, parts, suppliers }, transaction) => {
  for (let i = 1; i <= 10; i += 1) {
    const part = parts[i - 1];
    const workOrder = workOrders[i - 1];
    const unitCost = Number(part.averageUnitCost);
    const usageQty = (i % 3) + 1;

    await findWorkOrderLog(
      workOrder.id,
      i,
      {
        userId: technicians[(i - 1) % technicians.length].id,
        description: `${DEMO_PREFIX} nhật ký xử lý ${pad(i)}`,
        afterImageUrl: `/uploads/demo-after-${pad(i)}.jpg`,
        loggedAt: new Date(`2026-05-${pad(i)}T10:00:00Z`),
      },
      transaction
    );

    await findInventoryTransaction({
      partId: part.id,
      type: "RECEIPT",
      transactedAt: new Date(`2026-05-${pad(i)}T07:00:00Z`),
      defaults: {
        partId: part.id,
        createdById: admins[0].id,
        type: "RECEIPT",
        quantity: 20 + i,
        unitCost,
        remarks: `${DEMO_PREFIX} giao dịch nhập kho ${pad(i)}`,
      },
      transaction,
    });

    await findInventoryTransaction({
      partId: part.id,
      type: "USAGE",
      transactedAt: new Date(`2026-05-${pad(i)}T11:00:00Z`),
      defaults: {
        partId: part.id,
        workOrderId: workOrder.id,
        createdById: technicians[(i - 1) % technicians.length].id,
        type: "USAGE",
        quantity: -usageQty,
        unitCost,
        remarks: `${DEMO_PREFIX} giao dịch xuất kho ${pad(i)}`,
      },
      transaction,
    });

    await findOrCreate(
      PartUsage,
      { workOrderId: workOrder.id, partId: part.id },
      {
        quantity: usageQty,
        unitCost,
        totalCost: amount(unitCost * usageQty),
        notes: `${DEMO_PREFIX} sử dụng vật tư ${pad(i)}`,
      },
      transaction
    );

    await findComment({
      ticketId: tickets[i - 1].id,
      userId: requesters[(i - 1) % requesters.length].id,
      defaults: {
        userId: requesters[(i - 1) % requesters.length].id,
        content: `${DEMO_PREFIX} bình luận phiếu sự cố ${pad(i)}`,
        isEdited: false,
      },
      transaction,
    });

    await findOrCreate(
      Attachment,
      { fileName: `${DEMO_PREFIX.toLowerCase()}-attachment-${pad(i)}.txt` },
      {
        entityType: i % 2 === 0 ? "WORK_ORDER" : "TICKET",
        entityId: i % 2 === 0 ? workOrder.id : tickets[i - 1].id,
        fileUrl: `/uploads/${DEMO_PREFIX.toLowerCase()}-attachment-${pad(i)}.txt`,
        mimeType: "text/plain",
        uploadedById: admins[0].id,
      },
      transaction
    );

    await findNotification({
      recipientId: technicians[(i - 1) % technicians.length].id,
      entityId: workOrder.id,
      sentAt: new Date(`2026-05-${pad(i)}T08:00:00Z`),
      defaults: {
        actorId: admins[0].id,
        type: "DEMO_ASSIGNMENT",
        title: `${DEMO_PREFIX} thông báo phân công ${pad(i)}`,
        content: `Thông báo mẫu cho lệnh công việc ${workOrder.workOrderCode}`,
        entityType: "WORK_ORDER",
        entityId: workOrder.id,
        metadata: { workOrderCode: workOrder.workOrderCode },
        isRead: i % 2 === 0,
        readAt: i % 2 === 0 ? new Date(`2026-05-${pad(i)}T12:00:00Z`) : null,
      },
      transaction,
    });

    await findOrCreate(
      AuditLog,
      { action: `${DEMO_PREFIX}_SEEDED_${pad(i)}`, entityType: "DemoSeed", entityId: code("AUD", i) },
      {
        actorId: admins[0].id,
        beforeData: null,
        afterData: { index: i, table: "du_lieu_mau", description: "Dữ liệu mẫu đã được tạo/cập nhật" },
        ipAddress: "127.0.0.1",
      },
      transaction
    );

    const invoice = await findOrCreate(
      PurchaseInvoice,
      { invoiceNumber: code("PI", i) },
      {
        supplierId: suppliers[(i - 1) % suppliers.length].id,
        invoiceDate: date(i),
        expectedDeliveryDate: date(10 + i),
        actualDeliveryDate: i % 3 === 1 ? null : date(12 + i),
        totalAmount: amount((5 + i) * unitCost),
        status: statuses.invoice[(i - 1) % statuses.invoice.length],
        notes: `${DEMO_PREFIX} hóa đơn nhập mẫu ${pad(i)}`,
        confirmedBy: i % 3 === 1 ? null : admins[0].id,
        confirmedAt: i % 3 === 1 ? null : new Date(`2026-05-${pad(i)}T15:00:00Z`),
      },
      transaction
    );

    await findOrCreate(
      PurchaseInvoiceDetail,
      { purchaseInvoiceId: invoice.id, partId: part.id },
      {
        quantity: 5 + i,
        unitPrice: unitCost,
        totalPrice: amount((5 + i) * unitCost),
        quantityReceived: invoice.status === "PENDING" ? 0 : 5 + i,
      },
      transaction
    );
  }
};

const seedWarranties = async (assets, transaction) => {
  for (let i = 1; i <= 10; i += 1) {
    await findOrCreate(
      Warranty,
      { contractNumber: code("WRT", i) },
      {
        assetId: assets[i - 1].id,
        providerName: `Đơn vị bảo hành mẫu ${i}`,
        startDate: "2026-01-01",
        endDate: `2027-12-${pad(10 + i)}`,
        terms: `${DEMO_PREFIX} điều khoản bảo hành mẫu ${i}`,
        status: i === 10 ? "EXPIRED" : "ACTIVE",
      },
      transaction
    );
  }
};

const run = async () => {
  assertNonProduction();
  await sequelize.authenticate();

  await sequelize.transaction(async (transaction) => {
    const users = await seedUsers(transaction);
    const masterData = await seedMasterData(transaction);
    const assets = await seedAssets(masterData, transaction);
    const { suppliers, parts } = await seedSuppliersAndParts(transaction);
    const templates = await seedChecklistTemplates(transaction);
    const schedules = await seedSchedules(assets, templates, transaction);
    await seedWarranties(assets, transaction);
    const work = await seedTicketsAndWorkOrders({ assets, schedules, users }, transaction);
    await seedTransactionalRecords({ ...work, parts, suppliers }, transaction);
  });
};

if (require.main === module) {
  run()
    .then(async () => {
      console.log(`Đã seed dữ liệu mẫu. Mật khẩu tài khoản demo: ${DEMO_PASSWORD}`);
      await sequelize.close();
    })
    .catch(async (error) => {
      console.error("Seed dữ liệu mẫu thất bại:", error);
      await sequelize.close();
      process.exit(1);
    });
}

module.exports = { run };
