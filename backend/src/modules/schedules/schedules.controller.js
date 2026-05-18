const { Schedule, Asset, ChecklistTemplate, WorkOrder, User } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { WORK_ORDER_TYPE } = require("../../constants/enums");
const { createNotification } = require("../../services/notification.service");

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
  const schedule = await Schedule.findByPk(req.params.id, {
    include: [{ model: ChecklistTemplate, as: "checklistTemplate" }],
  });
  if (!schedule) throw new ApiError(404, "Schedule not found");

  const workOrder = await WorkOrder.create({
    workOrderCode: `PM-${Date.now()}`,
    assetId: schedule.assetId,
    scheduleId: schedule.id,
    technicianId: req.body.technicianId || null,
    type: WORK_ORDER_TYPE.PM,
    title: schedule.title,
    description: req.body.description || `Generated from PM schedule ${schedule.title}`,
    checklistSnapshot: schedule.checklistTemplate ? schedule.checklistTemplate.items : [],
  });

  await schedule.update({ lastGeneratedAt: new Date() });

  // Send notification to assigned technician
  if (req.body.technicianId) {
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

  res.status(201).json(workOrder);
});

module.exports = {
  listSchedules,
  getScheduleById,
  createSchedule,
  generatePmWorkOrder,
};
