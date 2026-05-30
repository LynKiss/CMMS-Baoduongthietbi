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
  Ticket,
} = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { INVENTORY_TRANSACTION_TYPE, USER_ROLES, WORK_ORDER_STATUS, WORK_ORDER_TYPE } = require("../../constants/enums");
const { createAuditLog } = require("../../services/audit-log.service");
const {
  PART_ISSUE_BLOCKED_STATUSES,
  assertCanTransitionWorkOrder,
  syncTicketStatusForWorkOrder,
} = require("../../domain/cmms-rules");
const { assertCanAccessWorkOrder, assertCanMutateWorkOrder } = require("../../services/access-control.service");

const safeUserAttrs = ["id", "name", "email", "role"];
const safeAssetAttrs = ["id", "assetCode", "name", "location", "equipmentType", "status"];

const recomputeTotal = (workOrder) => {
  const labor = Number(workOrder.laborCost || 0);
  const parts = Number(workOrder.partsCost || 0);
  return Number((labor + parts).toFixed(2));
};

const detailIncludes = [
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
  { model: Ticket, as: "ticket" },
];

const syncTicketForWorkOrder = async (workOrder, nextStatus, transaction = null) => {
  if (workOrder.type !== WORK_ORDER_TYPE.CM || !workOrder.ticketId) return;
  const ticketStatus = syncTicketStatusForWorkOrder(nextStatus);
  if (!ticketStatus) return;
  const ticketUpdate = { status: ticketStatus };
  if (ticketStatus === "RESOLVED") ticketUpdate.resolvedAt = new Date();
  await Ticket.update(ticketUpdate, { where: { id: workOrder.ticketId }, transaction });
};

const recomputeWorkOrderCosts = async (workOrder, transaction) => {
  const partUsages = await PartUsage.findAll({
    where: { workOrderId: workOrder.id },
    transaction,
  });
  const partsCost = partUsages.reduce((sum, usage) => {
    const netQuantity = Math.max(0, Number(usage.quantity || 0) - Number(usage.returnedQuantity || 0));
    return sum + netQuantity * Number(usage.unitCost || 0);
  }, 0);
  const roundedPartsCost = Number(partsCost.toFixed(2));
  await workOrder.update(
    {
      partsCost: roundedPartsCost,
      totalCost: roundedPartsCost + Number(workOrder.laborCost || 0),
    },
    { transaction }
  );
};

const loadScopedWorkOrder = async (id, user, options = {}) => {
  const workOrder = await WorkOrder.findByPk(id, {
    include: [{ model: Ticket, as: "ticket" }],
    ...options,
  });
  await assertCanAccessWorkOrder(user, workOrder);
  return workOrder;
};

const listWorkOrders = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};
  const ticketInclude = { model: Ticket, as: "ticket" };

  if (req.query.status) where.status = req.query.status;
  if (req.query.type) where.type = req.query.type;
  if (req.query.technicianId) where.technicianId = req.query.technicianId;
  if (req.query.assetId) where.assetId = req.query.assetId;

  if (req.user.role === USER_ROLES.TECHNICIAN) {
    where.technicianId = req.user.id;
  }
  if (req.user.role === USER_ROLES.USER) {
    ticketInclude.required = true;
    ticketInclude.where = { requesterId: req.user.id };
  }

  const result = await WorkOrder.findAndCountAll({
    where,
    include: [
      ticketInclude,
      { model: WorkOrderLog, as: "logs" },
      { model: PartUsage, as: "partUsages", include: [{ model: Part, as: "part" }] },
      { model: Asset, as: "asset", attributes: safeAssetAttrs },
      { model: User, as: "technician", attributes: safeUserAttrs },
    ],
    limit,
    offset,
    distinct: true,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const getWorkOrderById = asyncHandler(async (req, res) => {
  const workOrder = await WorkOrder.findByPk(req.params.id, {
    include: detailIncludes,
    order: [
      [{ model: WorkOrderLog, as: "logs" }, "loggedAt", "DESC"],
      [{ model: InventoryTransaction, as: "inventoryTransactions" }, "transactedAt", "DESC"],
    ],
  });

  if (!workOrder) throw new ApiError(404, "Work order not found");
  await assertCanAccessWorkOrder(req.user, workOrder);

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
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  await assertCanMutateWorkOrder(req.user, workOrder);

  const beforeData = workOrder.toJSON();
  const payload = { ...req.body };
  if (payload.status && payload.status !== workOrder.status) {
    assertCanTransitionWorkOrder(workOrder.status, payload.status);
  }

  await workOrder.update(payload);

  if (payload.laborCost !== undefined || payload.partsCost !== undefined) {
    await workOrder.update({ totalCost: recomputeTotal(workOrder) });
  }
  if (payload.status && payload.status !== beforeData.status) {
    await syncTicketForWorkOrder(workOrder, payload.status);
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
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  await assertCanMutateWorkOrder(req.user, workOrder);
  assertCanTransitionWorkOrder(workOrder.status, WORK_ORDER_STATUS.IN_PROGRESS);

  const beforeData = workOrder.toJSON();
  const startedAt = workOrder.startedAt || new Date();
  await workOrder.update({
    status: WORK_ORDER_STATUS.IN_PROGRESS,
    startedAt,
  });
  await syncTicketForWorkOrder(workOrder, WORK_ORDER_STATUS.IN_PROGRESS);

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
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  await assertCanMutateWorkOrder(req.user, workOrder);
  assertCanTransitionWorkOrder(workOrder.status, WORK_ORDER_STATUS.COMPLETED);

  const beforeData = workOrder.toJSON();
  const completedAt = new Date();
  const startedAt = workOrder.startedAt ? new Date(workOrder.startedAt) : completedAt;
  const computedDowntime = Math.max(0, Math.round((completedAt.getTime() - startedAt.getTime()) / 60000));

  const downtimeMinutes =
    req.body.downtimeMinutes !== undefined && req.body.downtimeMinutes !== null
      ? Number(req.body.downtimeMinutes)
      : computedDowntime;
  const resolutionSummary = req.body.resolutionSummary ?? workOrder.resolutionSummary ?? null;
  const laborCost = req.body.laborCost !== undefined ? Number(req.body.laborCost) : Number(workOrder.laborCost || 0);

  await workOrder.update({
    status: WORK_ORDER_STATUS.COMPLETED,
    completedAt,
    startedAt,
    downtimeMinutes,
    resolutionSummary,
    laborCost,
    totalCost: laborCost + Number(workOrder.partsCost || 0),
    failureMode: req.body.failureMode ?? workOrder.failureMode,
    causeCode: req.body.causeCode ?? workOrder.causeCode,
    remedyCode: req.body.remedyCode ?? workOrder.remedyCode,
    downtimeCategory: req.body.downtimeCategory ?? workOrder.downtimeCategory,
    severity: req.body.severity ?? workOrder.severity,
    safetyImpact: req.body.safetyImpact ?? workOrder.safetyImpact,
  });
  await syncTicketForWorkOrder(workOrder, WORK_ORDER_STATUS.COMPLETED);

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

const verifyWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  assertCanTransitionWorkOrder(workOrder.status, WORK_ORDER_STATUS.VERIFIED);

  const beforeData = workOrder.toJSON();
  await workOrder.update({
    status: WORK_ORDER_STATUS.VERIFIED,
    verifiedAt: new Date(),
    resolutionSummary: req.body?.verificationNote || workOrder.resolutionSummary,
  });
  await syncTicketForWorkOrder(workOrder, WORK_ORDER_STATUS.VERIFIED);

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_VERIFIED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const rejectWorkOrder = asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || "").trim();
  if (!reason) throw new ApiError(400, "Rejection reason is required");

  const result = await sequelize.transaction(async (transaction) => {
    const workOrder = await WorkOrder.findByPk(req.params.id, {
      include: [{ model: Ticket, as: "ticket" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!workOrder) throw new ApiError(404, "Work order not found");
    await assertCanAccessWorkOrder(req.user, workOrder);

    if (workOrder.status !== WORK_ORDER_STATUS.COMPLETED) {
      throw new ApiError(400, "Only completed work orders can be rejected");
    }

    const beforeData = workOrder.toJSON();
    await workOrder.update(
      {
        status: WORK_ORDER_STATUS.IN_PROGRESS,
        completedAt: null,
        verifiedAt: null,
        lastRejectedAt: new Date(),
        lastRejectionReason: reason,
        reworkCount: Number(workOrder.reworkCount || 0) + 1,
        resolutionSummary: reason,
      },
      { transaction }
    );
    await syncTicketForWorkOrder(workOrder, WORK_ORDER_STATUS.IN_PROGRESS, transaction);

    await createAuditLog({
      actorId: req.user.id,
      action: "WORK_ORDER_REJECTED",
      entityType: "WorkOrder",
      entityId: workOrder.id,
      beforeData,
      afterData: workOrder.toJSON(),
      ipAddress: req.ip,
    });

    return workOrder;
  });

  res.json(result);
});

const closeWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  assertCanTransitionWorkOrder(workOrder.status, WORK_ORDER_STATUS.CLOSED);

  if (workOrder.status !== WORK_ORDER_STATUS.VERIFIED) {
    throw new ApiError(400, "Work order must be verified before closing");
  }

  const beforeData = workOrder.toJSON();
  await workOrder.update({
    status: WORK_ORDER_STATUS.CLOSED,
    closedAt: new Date(),
  });
  await syncTicketForWorkOrder(workOrder, WORK_ORDER_STATUS.CLOSED);

  await createAuditLog({
    actorId: req.user.id,
    action: "WORK_ORDER_CLOSED",
    entityType: "WorkOrder",
    entityId: workOrder.id,
    beforeData,
    afterData: workOrder.toJSON(),
    ipAddress: req.ip,
  });

  res.json(workOrder);
});

const cancelWorkOrder = asyncHandler(async (req, res) => {
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  assertCanTransitionWorkOrder(workOrder.status, WORK_ORDER_STATUS.CANCELLED);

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
  const workOrder = await loadScopedWorkOrder(req.params.id, req.user);
  await assertCanMutateWorkOrder(req.user, workOrder);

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
  await loadScopedWorkOrder(req.params.id, req.user);
  const log = await WorkOrderLog.findOne({ where: { id: req.params.logId, workOrderId: req.params.id } });
  if (!log) throw new ApiError(404, "Repair log not found");

  if (req.user.role !== USER_ROLES.ADMIN && log.userId !== req.user.id) {
    throw new ApiError(403, "Access denied");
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
  await loadScopedWorkOrder(req.params.id, req.user);
  const log = await WorkOrderLog.findOne({ where: { id: req.params.logId, workOrderId: req.params.id } });
  if (!log) throw new ApiError(404, "Repair log not found");

  if (req.user.role !== USER_ROLES.ADMIN && log.userId !== req.user.id) {
    throw new ApiError(403, "Access denied");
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
  if (PART_ISSUE_BLOCKED_STATUSES.has(workOrder.status)) {
    throw new ApiError(400, "Cannot issue parts for a completed, verified, closed, or cancelled work order");
  }
  if (!partId) throw new ApiError(400, "Missing part id");
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new ApiError(400, "Part quantity must be greater than 0");
  }

  const part = await Part.findByPk(partId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!part || !part.isActive) throw new ApiError(404, `Part ${partId} not found`);
  if (part.stockOnHand < qty) {
    throw new ApiError(400, `Part "${part.name}" does not have enough stock (${part.stockOnHand} available, ${qty} required)`);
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
      remarks: notes || `Issued to ${workOrder.workOrderCode}`,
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
    const workOrder = await WorkOrder.findByPk(id, {
      include: [{ model: Ticket, as: "ticket" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    await assertCanMutateWorkOrder(req.user, workOrder);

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
    throw new ApiError(400, "At least one part line is required");
  }

  const result = await sequelize.transaction(async (transaction) => {
    const workOrder = await WorkOrder.findByPk(id, {
      include: [{ model: Ticket, as: "ticket" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    await assertCanMutateWorkOrder(req.user, workOrder);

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

const returnPartUsage = asyncHandler(async (req, res) => {
  const { id, usageId } = req.params;
  const result = await sequelize.transaction(async (transaction) => {
    const workOrder = await WorkOrder.findByPk(id, {
      include: [{ model: Ticket, as: "ticket" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!workOrder) throw new ApiError(404, "Work order not found");
    await assertCanMutateWorkOrder(req.user, workOrder);
    if ([WORK_ORDER_STATUS.CLOSED, WORK_ORDER_STATUS.CANCELLED].includes(workOrder.status)) {
      throw new ApiError(400, "Cannot return parts for a closed or cancelled work order");
    }

    const usage = await PartUsage.findOne({
      where: { id: usageId, workOrderId: id },
      include: [{ model: Part, as: "part" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!usage) throw new ApiError(404, "Part usage not found");

    const qty = Number(req.body?.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new ApiError(400, "Return quantity must be greater than 0");
    }

    const remainingQuantity = Number(usage.quantity || 0) - Number(usage.returnedQuantity || 0);
    if (qty > remainingQuantity) {
      throw new ApiError(400, `Cannot return more than remaining issued quantity (${remainingQuantity})`);
    }

    const part = await Part.findByPk(usage.partId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!part || !part.isActive) throw new ApiError(404, "Part not found");

    const beforeData = {
      workOrder: workOrder.toJSON(),
      usage: usage.toJSON(),
      part: part.toJSON(),
    };
    await usage.update(
      { returnedQuantity: Number(usage.returnedQuantity || 0) + qty },
      { transaction }
    );
    await part.update({ stockOnHand: Number(part.stockOnHand || 0) + qty }, { transaction });

    const inventoryTransaction = await InventoryTransaction.create(
      {
        partId: part.id,
        workOrderId: workOrder.id,
        createdById: req.user.id,
        type: INVENTORY_TRANSACTION_TYPE.RETURN,
        quantity: qty,
        unitCost: usage.unitCost,
        remarks: req.body?.remarks || `Returned from ${workOrder.workOrderCode}`,
      },
      { transaction }
    );

    await recomputeWorkOrderCosts(workOrder, transaction);

    await createAuditLog({
      actorId: req.user.id,
      action: "WORK_ORDER_PART_RETURNED",
      entityType: "WorkOrder",
      entityId: workOrder.id,
      beforeData,
      afterData: {
        usageId: usage.id,
        partId: part.id,
        partCode: part.partCode,
        quantity: qty,
        returnedQuantity: usage.returnedQuantity,
        stockAfter: part.stockOnHand,
        transactionId: inventoryTransaction.id,
      },
      ipAddress: req.ip,
    });

    return { usage, part, transaction: inventoryTransaction, workOrder };
  });

  res.json(result);
});

module.exports = {
  listWorkOrders,
  getWorkOrderById,
  updateWorkOrder,
  startWorkOrder,
  completeWorkOrder,
  verifyWorkOrder,
  rejectWorkOrder,
  closeWorkOrder,
  cancelWorkOrder,
  addRepairLog,
  updateRepairLog,
  deleteRepairLog,
  addPartUsage,
  bulkAddPartUsage,
  returnPartUsage,
};
