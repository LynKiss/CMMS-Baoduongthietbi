const { Ticket, Asset, User, WorkOrder, WorkOrderLog, PartUsage, Part } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { createAuditLog } = require("../../services/audit-log.service");
const { createNotification } = require("../../services/notification.service");
const { USER_ROLES, WORK_ORDER_TYPE, TICKET_STATUS } = require("../../constants/enums");

const createTicketCode = () => `TCK-${Date.now()}`;

const listTickets = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = {};

  if (req.user.role === USER_ROLES.USER) {
    where.requesterId = req.user.id;
  }
  if (req.query.status) where.status = req.query.status;
  if (req.query.priority) where.priority = req.query.priority;

  const result = await Ticket.findAndCountAll({
    where,
    include: [
      { model: Asset, as: "asset" },
      { model: User, as: "requester" },
      { model: User, as: "assignedTechnician" },
      { model: WorkOrder, as: "workOrder" },
    ],
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.create({
    ...req.body,
    ticketCode: createTicketCode(),
    requesterId: req.user.id,
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "TICKET_CREATED",
    entityType: "Ticket",
    entityId: ticket.id,
    afterData: ticket.toJSON(),
    ipAddress: req.ip,
  });

  res.status(201).json(ticket);
});

const assignTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByPk(req.params.id);
  if (!ticket) throw new ApiError(404, "Ticket not found");

  const beforeData = ticket.toJSON();
  await ticket.update({
    assignedTechnicianId: req.body.assignedTechnicianId,
    status: TICKET_STATUS.ASSIGNED,
    respondedAt: ticket.respondedAt || new Date(),
  });

  await createAuditLog({
    actorId: req.user.id,
    action: "TICKET_ASSIGNED",
    entityType: "Ticket",
    entityId: ticket.id,
    beforeData,
    afterData: ticket.toJSON(),
    ipAddress: req.ip,
  });

  // Send notification to assigned technician
  if (req.body.assignedTechnicianId) {
    const assigner = await User.findByPk(req.user.id);
    await createNotification({
      recipientId: req.body.assignedTechnicianId,
      actorId: req.user.id,
      type: "ASSIGNMENT",
      title: `Bạn được phân công sự cố ${ticket.ticketCode}`,
      content: `${assigner?.name || "Quản trị viên"} đã phân công bạn xử lý sự cố: ${ticket.title}`,
      entityType: "Ticket",
      entityId: ticket.id,
      metadata: {
        ticketCode: ticket.ticketCode,
        ticketTitle: ticket.title,
        assignedBy: assigner?.name,
      },
    });
  }

  res.json(ticket);
});

const createCorrectiveWorkOrder = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByPk(req.params.id);
  if (!ticket) throw new ApiError(404, "Ticket not found");
  const existed = await WorkOrder.findOne({ where: { ticketId: ticket.id } });
  if (existed) {
    return res.status(200).json({
      message: "Work order already exists for this ticket",
      existed: true,
      workOrder: existed,
    });
  }

  const workOrder = await WorkOrder.create({
    workOrderCode: `WO-${Date.now()}`,
    assetId: ticket.assetId,
    ticketId: ticket.id,
    technicianId: ticket.assignedTechnicianId,
    type: WORK_ORDER_TYPE.CM,
    title: req.body.title || ticket.title,
    description: req.body.description || ticket.description,
  });

  res.status(201).json(workOrder);
});

const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByPk(req.params.id, {
    include: [
      { model: Asset, as: "asset" },
      { model: User, as: "requester" },
      { model: User, as: "assignedTechnician" },
      {
        model: WorkOrder,
        as: "workOrder",
        include: [
          { model: WorkOrderLog, as: "logs" },
          { model: PartUsage, as: "partUsages", include: [{ model: Part, as: "part" }] },
        ],
      },
    ],
  });

  if (!ticket) throw new ApiError(404, "Ticket not found");
  res.json(ticket);
});

module.exports = {
  listTickets,
  getTicketById,
  createTicket,
  assignTicket,
  createCorrectiveWorkOrder,
};
