const { sequelize, Ticket, Asset, User, WorkOrder, WorkOrderLog, PartUsage, Part } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { createAuditLog } = require("../../services/audit-log.service");
const { createNotification } = require("../../services/notification.service");
const { USER_ROLES, WORK_ORDER_TYPE, TICKET_STATUS } = require("../../constants/enums");
const { assertCanAccessTicket, buildTicketScopeWhere } = require("../../services/access-control.service");
const { generateDocumentCode } = require("../../utils/sequence");

const ticketIncludes = [
  { model: Asset, as: "asset" },
  { model: User, as: "requester" },
  { model: User, as: "assignedTechnician" },
  { model: WorkOrder, as: "workOrder" },
];

const listTickets = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const where = buildTicketScopeWhere(req.user);

  if (req.query.status) where.status = req.query.status;
  if (req.query.priority) where.priority = req.query.priority;

  const result = await Ticket.findAndCountAll({
    where,
    include: ticketIncludes,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.create({
    ...req.body,
    ticketCode: await generateDocumentCode({ model: Ticket, field: "ticketCode", prefix: "TCK" }),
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

  const technician = await User.findByPk(req.body.assignedTechnicianId);
  if (!technician || technician.role !== USER_ROLES.TECHNICIAN || !technician.isActive) {
    throw new ApiError(400, "Assigned user must be an active technician");
  }

  const beforeData = ticket.toJSON();
  await ticket.update({
    assignedTechnicianId: technician.id,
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

  const assigner = await User.findByPk(req.user.id);
  await createNotification({
    recipientId: technician.id,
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

  res.json(ticket);
});

const createCorrectiveWorkOrder = asyncHandler(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const ticket = await Ticket.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!ticket) throw new ApiError(404, "Ticket not found");

    const existed = await WorkOrder.findOne({ where: { ticketId: ticket.id }, transaction });
    if (existed) {
      return {
        statusCode: 200,
        payload: {
          message: "Work order already exists for this ticket",
          existed: true,
          workOrder: existed,
        },
      };
    }

    const workOrder = await WorkOrder.create(
      {
        workOrderCode: await generateDocumentCode({
          model: WorkOrder,
          field: "workOrderCode",
          prefix: "WO",
          transaction,
        }),
        assetId: ticket.assetId,
        ticketId: ticket.id,
        technicianId: ticket.assignedTechnicianId,
        type: WORK_ORDER_TYPE.CM,
        title: req.body.title || ticket.title,
        description: req.body.description || ticket.description,
      },
      { transaction }
    );

    await createAuditLog({
      actorId: req.user.id,
      action: "WORK_ORDER_CREATED_FROM_TICKET",
      entityType: "WorkOrder",
      entityId: workOrder.id,
      afterData: workOrder.toJSON(),
      ipAddress: req.ip,
    });

    return { statusCode: 201, payload: workOrder };
  });

  res.status(result.statusCode).json(result.payload);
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
  await assertCanAccessTicket(req.user, ticket);
  res.json(ticket);
});

module.exports = {
  listTickets,
  getTicketById,
  createTicket,
  assignTicket,
  createCorrectiveWorkOrder,
};
