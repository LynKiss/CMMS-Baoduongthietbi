const { sequelize, Schedule, Asset, ChecklistTemplate, WorkOrder, User } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { WORK_ORDER_STATUS, WORK_ORDER_TYPE } = require("../../constants/enums");
const { createNotification } = require("../../services/notification.service");
const { createAuditLog } = require("../../services/audit-log.service");
const { calculateNextScheduleDue } = require("../../domain/cmms-rules");
const { generateDocumentCode } = require("../../utils/sequence");

const listSchedules = asyncHandler(async (req, res) => {
  const schedules = await Schedule.findAll({
    include: [
      { model: Asset, as: "asset" },
      { model: ChecklistTemplate, as: "checklistTemplate" },
    ],
    order: [["nextDueDate", "ASC"]],
  });

  res.json(schedules);
});

const createSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.create(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "SCHEDULE_CREATED",
    entityType: "Schedule",
    entityId: schedule.id,
    afterData: schedule.toJSON(),
    ipAddress: req.ip,
  });
  res.status(201).json(schedule);
});

const getScheduleById = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findByPk(req.params.id, {
    include: [
      { model: Asset, as: "asset" },
      { model: ChecklistTemplate, as: "checklistTemplate" },
      { model: WorkOrder, as: "workOrders" },
    ],
  });

  if (!schedule) throw new ApiError(404, "Schedule not found");
  res.json(schedule);
});

const generatePmWorkOrder = asyncHandler(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const schedule = await Schedule.findByPk(req.params.id, {
      include: [{ model: ChecklistTemplate, as: "checklistTemplate" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!schedule || !schedule.isActive) throw new ApiError(404, "Schedule not found");

    const dueDate = schedule.nextDueDate || null;
    const dueRunHours = schedule.nextDueRunHours || null;
    const existed = await WorkOrder.findOne({
      where: {
        scheduleId: schedule.id,
        ...(dueDate ? { dueDate } : {}),
        ...(dueRunHours ? { dueRunHours } : {}),
      },
      transaction,
    });
    if (existed) {
      return { statusCode: 200, payload: { existed: true, workOrder: existed } };
    }

    const workOrder = await WorkOrder.create(
      {
        workOrderCode: await generateDocumentCode({
          model: WorkOrder,
          field: "workOrderCode",
          prefix: "WO",
          transaction,
        }),
        assetId: schedule.assetId,
        scheduleId: schedule.id,
        technicianId: req.body.technicianId || null,
        type: WORK_ORDER_TYPE.PM,
        status: WORK_ORDER_STATUS.SCHEDULED,
        title: schedule.title,
        description: req.body.description || `Generated from PM schedule ${schedule.title}`,
        checklistSnapshot: schedule.checklistTemplate ? schedule.checklistTemplate.items : [],
        dueDate,
        dueRunHours,
      },
      { transaction }
    );

    await schedule.update({ lastGeneratedAt: new Date(), ...calculateNextScheduleDue(schedule) }, { transaction });

    await createAuditLog({
      actorId: req.user.id,
      action: "PM_WORK_ORDER_GENERATED",
      entityType: "WorkOrder",
      entityId: workOrder.id,
      afterData: workOrder.toJSON(),
      ipAddress: req.ip,
    });

    return { statusCode: 201, payload: workOrder };
  });

  const workOrder = result.payload.workOrder || result.payload;
  if (req.body.technicianId && !result.payload.existed) {
    const assigner = await User.findByPk(req.user.id);
    await createNotification({
      recipientId: req.body.technicianId,
      actorId: req.user.id,
      type: "ASSIGNMENT",
      title: `Bạn được phân công bảo trì ${workOrder.workOrderCode}`,
      content: `${assigner?.name || "Quản trị viên"} đã phân công bạn thực hiện bảo trì: ${workOrder.title}`,
      entityType: "WorkOrder",
      entityId: workOrder.id,
      metadata: {
        workOrderCode: workOrder.workOrderCode,
        workOrderTitle: workOrder.title,
        assignedBy: assigner?.name,
      },
    });
  }

  res.status(result.statusCode).json(result.payload);
});

module.exports = {
  listSchedules,
  getScheduleById,
  createSchedule,
  generatePmWorkOrder,
};
