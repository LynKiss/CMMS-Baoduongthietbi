const {
  sequelize,
  WorkOrder,
  WorkOrderLog,
  PartUsage,
  Part,
  InventoryTransaction,
  Asset,
  User,
  AuditLog,
} = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const {
  INVENTORY_TRANSACTION_TYPE,
  WORK_ORDER_STATUS,
} = require("../../constants/enums");
const { createAuditLog } = require("../../services/audit-log.service");

const safeUserAttrs = ["id", "name", "email", "role"];
const safeAssetAttrs = ["id", "assetCode", "name", "location", "equipmentType", "status"];

const recomputeTotal = (workOrder) => {
  const labor = Number(workOrder.laborCost || 0);
  const parts = Number(workOrder.partsCost || 0);
  return Number((labor + parts).toFixed(2));
};

const listWorkOrders = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};

  if (req.query.status) where.status = req.query.status;
  if (req.query.type) where.type = req.query.type;
  if (req.query.technicianId) where.technicianId = req.query.technicianId;
  if (req.query.assetId) where.assetId = req.query.assetId;

  const result = await WorkOrder.findAndCountAll({
    where,
    include: [
      { model: WorkOrderLog, as: "logs" },
      { model: PartUsage, as: "partUsages", include: [{ model: Part, as: "part" }] },
      { model: Asset, as: "asset", attributes: safeAssetAttrs },
      { model: User, as: "technician", attributes: safeUserAttrs },
    ],
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const getWorkOrderById = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id, {
    include: [
      {
        model: WorkOrderLog,
        as: "logs",
        include: [{ model: User, as: "user", attributes: safeUserAttrs }],
      },
      {
        model: PartUsage,
        as: "partUsages",
        include: [{ model: Part, as: "part" }],
      },
      {
        model: InventoryTransaction,
        as: "inventoryTransactions",
        include: [
          { model: Part, as: "part" },
          { model: User, as: "createdBy", attributes: safeUserAttrs },
        ],
      },
      { model: Asset, as: "asset", attributes: safeAssetAttrs },
      { model: User, as: "technician", attributes: safeUserAttrs },
    ],
    order: [
      [{ model: WorkOrderLog, as: "logs" }, "loggedAt", "DESC"],
      [{ model: InventoryTransaction, as: "inventoryTransactions" }, "transactedAt", "DESC"],
    ],
  });

  if (!workOrder) throw new ApiError(404, "Work order not found");

  const auditTrail = await AuditLog.findAll({
    where: { entityType: "WorkOrder", entityId: String(workOrder.id) },
    include: [{ model: User, as: "actor", attributes: safeUserAttrs }],
    order: [["createdAt", "DESC"]],
    limit: 50,
  });

  const payload = workOrder.toJSON();
  payload.auditTrail = auditTrail.map((entry) => entry.toJSON());

  res.json(payload);
});

const updateWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id);
  if (!workOrder) throw new ApiError(404, "Work order not found");

  const beforeData = workOrder.toJSON();
  await workOrder.update(req.body);

  if (req.body.laborCost !== undefined || req.body.partsCost !== undefined) {
    await workOrder.update({ totalCost: recomputeTotal(workOrder) });
  }

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_UPDATED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const startWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id);
  if (!workOrder) throw new ApiError(404, "Work order not found");

  if (workOrder.status === WORK_ORDER_STATUS.COMPLETED || workOrder.status === WORK_ORDER_STATUS.CLOSED) {
    throw new ApiError(400, "Lệnh công việc đã hoàn thành, không thể bắt đầu lại");
  }

  const beforeData = workOrder.toJSON();
  const startedAt = workOrder.startedAt || new Date();
  await workOrder.update({
    status: WORK_ORDER_STATUS.IN_PROGRESS,
    startedAt,
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_STARTED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const completeWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id);
  if (!workOrder) throw new ApiError(404, "Work order not found");

  const beforeData = workOrder.toJSON();
  const completedAt = new Date();
  const startedAt = workOrder.startedAt ? new Date(workOrder.startedAt) : completedAt;
  const computedDowntime = Math.max(
    0,
    Math.round((completedAt.getTime() - startedAt.getTime()) / 60000)
  );

  const downtimeMinutes =
    req.body.downtimeMinutes !== undefined && req.body.downtimeMinutes !== null
      ? Number(req.body.downtimeMinutes)
      : computedDowntime;

  const resolutionSummary = req.body.resolutionSummary ?? workOrder.resolutionSummary ?? null;
  const laborCost =
    req.body.laborCost !== undefined ? Number(req.body.laborCost) : Number(workOrder.laborCost || 0);

  await workOrder.update({
    status: WORK_ORDER_STATUS.COMPLETED,
    completedAt,
    startedAt,
    downtimeMinutes,
    resolutionSummary,
    laborCost,
    totalCost: laborCost + Number(workOrder.partsCost || 0),
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_COMPLETED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const cancelWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id);
  if (!workOrder) throw new ApiError(404, "Work order not found");

  const beforeData = workOrder.toJSON();
  await workOrder.update({
    status: WORK_ORDER_STATUS.CANCELLED,
    resolutionSummary: req.body?.reason || workOrder.resolutionSummary,
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_CANCELLED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const addRepairLog = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id);
  if (!workOrder) throw new ApiError(404, "Work order not found");

  const log = await WorkOrderLog.create({
    workOrderId: workOrder.id,
    userId: req.user.id,
    description: req.body.description,
    beforeImageUrl: req.body.beforeImageUrl,
    afterImageUrl: req.body.afterImageUrl,
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_LOG_ADDED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    afterData: log.toJSON(),
    ipAddress: req.ip,
  });

  const enriched = await WorkOrderLog.findByPk(log.id, {
    include: [{ model: User, as: "user", attributes: safeUserAttrs }],
  });

  res.status(201).json(enriched);
});

const updateRepairLog = asyncHandler(async (req, res) => {
  const log = await WorkOrderLog.findByPk(req.params.logId);
  if (!log) throw new ApiError(404, "Repair log not found");

  if (req.user.role !== "ADMIN" && log.userId !== req.user.id) {
    throw new ApiError(403, "Bạn không có quyền sửa nhật ký này");
  }

  const beforeData = log.toJSON();
  await log.update({
    description: req.body.description ?? log.description,
    beforeImageUrl: req.body.beforeImageUrl ?? log.beforeImageUrl,
    afterImageUrl: req.body.afterImageUrl ?? log.afterImageUrl,
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_LOG_UPDATED",
    entityType: "WorkOrder",
    entityId: log.workOrderId,
    beforeData,
    afterData: log.toJSON(),
    ipAddress: req.ip,
  });

  const enriched = await WorkOrderLog.findByPk(log.id, {
    include: [{ model: User, as: "user", attributes: safeUserAttrs }],
  });

  res.json(enriched);
});

const deleteRepairLog = asyncHandler(async (req, res) => {
  const log = await WorkOrderLog.findByPk(req.params.logId);
  if (!log) throw new ApiError(404, "Repair log not found");

  if (req.user.role !== "ADMIN" && log.userId !== req.user.id) {
    throw new ApiError(403, "Bạn không có quyền xoá nhật ký này");
  }

  const beforeData = log.toJSON();
  await log.destroy();

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_LOG_DELETED",
    entityType: "WorkOrder",
    entityId: log.workOrderId,
    beforeData,
    ipAddress: req.ip,
  });

  res.status(204).send();
});

const issuePartUsageLine = async ({ transaction, workOrder, line, user, ip }) => {
  const { partId, quantity, notes } = line;
  if (!partId) throw new ApiError(400, "Thiếu mã vật tư");
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new ApiError(400, "Số lượng vật tư phải là số dương");
  }

  const part = await Part.findByPk(partId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!part) throw new ApiError(404, `Không tìm thấy vật tư ${partId}`);
  if (part.stockOnHand < qty) {
    throw new ApiError(
      400,
      `Vật tư "${part.name}" không đủ tồn kho (còn ${part.stockOnHand}, cần ${qty})`
    );
  }

  const unitCost = Number(part.averageUnitCost || 0);
  const totalCost = Number((unitCost * qty).toFixed(2));

  const usage = await PartUsage.create(
    {
      workOrderId: workOrder.id,
      partId,
      quantity: qty,
      unitCost,
      totalCost,
      notes: notes || null,
    },
    { transaction }
  );

  await part.update({ stockOnHand: part.stockOnHand - qty }, { transaction });

  await InventoryTransaction.create(
    {
      partId,
      workOrderId: workOrder.id,
      createdById: user.id,
      type: INVENTORY_TRANSACTION_TYPE.USAGE,
      quantity: -Math.abs(qty),
      unitCost,
      remarks: notes || `Xuất cho lệnh ${workOrder.workOrderCode}`,
    },
    { transaction }
  );

  await createAuditLog({
    actorId: user.id,
    action: "WORK_ORDER_PART_ISSUED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    afterData: {
      partId,
      partCode: part.partCode,
      partName: part.name,
      quantity: qty,
      unitCost,
      totalCost,
      stockAfter: part.stockOnHand - qty,
    },
    ipAddress: ip,
  });

  return { usage, totalCost };
};

const addPartUsage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await sequelize.transaction(async (transaction) => {
    const workOrder = await WorkOrder.findByPk(id, { transaction });
    if (!workOrder) throw new ApiError(404, "Work order not found");

    const { usage, totalCost } = await issuePartUsageLine({
      transaction,
      workOrder,
      line: req.body,
      user: req.user,
      ip: req.ip,
    });

    const partsCost = Number(workOrder.partsCost || 0) + totalCost;
    await workOrder.update(
      { partsCost, totalCost: partsCost + Number(workOrder.laborCost || 0) },
      { transaction }
    );

    return usage;
  });

  res.status(201).json(result);
});

const bulkAddPartUsage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lines = Array.isArray(req.body?.lines) ? req.body.lines : [];
  if (lines.length === 0) {
    throw new ApiError(400, "Vui lòng nhập ít nhất một dòng vật tư");
  }

  const result = await sequelize.transaction(async (transaction) => {
    const workOrder = await WorkOrder.findByPk(id, { transaction });
    if (!workOrder) throw new ApiError(404, "Work order not found");

    let totalAdded = 0;
    const created = [];
    for (const line of lines) {
      const { usage, totalCost } = await issuePartUsageLine({
        transaction,
        workOrder,
        line,
        user: req.user,
        ip: req.ip,
      });
      totalAdded += totalCost;
      created.push(usage);
    }

    const partsCost = Number(workOrder.partsCost || 0) + totalAdded;
    await workOrder.update(
      { partsCost, totalCost: partsCost + Number(workOrder.laborCost || 0) },
      { transaction }
    );

    return created;
  });

  res.status(201).json({ created: result.length, totalAddedLines: result.length, usages: result });
});

module.exports = {
  listWorkOrders,
  getWorkOrderById,
  updateWorkOrder,
  startWorkOrder,
  completeWorkOrder,
  cancelWorkOrder,
  addRepairLog,
  updateRepairLog,
  deleteRepairLog,
  addPartUsage,
  bulkAddPartUsage,
};
