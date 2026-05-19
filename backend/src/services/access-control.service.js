const { Op } = require("sequelize");
const ApiError = require("../utils/api-error");
const { Ticket, WorkOrder } = require("../models");
const { USER_ROLES } = require("../constants/enums");

const buildTicketScopeWhere = (user) => {
  if (user.role === USER_ROLES.ADMIN) return {};
  if (user.role === USER_ROLES.TECHNICIAN) return { assignedTechnicianId: user.id };
  return { requesterId: user.id };
};

const buildWorkOrderScopeWhere = (user) => {
  if (user.role === USER_ROLES.ADMIN) return {};
  if (user.role === USER_ROLES.TECHNICIAN) return { technicianId: user.id };
  return { "$ticket.requesterId$": user.id };
};

const assertCanAccessTicket = async (user, ticketOrId) => {
  const ticket = typeof ticketOrId === "string" ? await Ticket.findByPk(ticketOrId) : ticketOrId;
  if (!ticket) throw new ApiError(404, "Ticket not found");
  if (user.role === USER_ROLES.ADMIN) return ticket;
  if (user.role === USER_ROLES.TECHNICIAN && ticket.assignedTechnicianId === user.id) return ticket;
  if (ticket.requesterId === user.id) return ticket;
  throw new ApiError(404, "Ticket not found");
};

const assertCanAccessWorkOrder = async (user, workOrderOrId) => {
  const workOrder =
    typeof workOrderOrId === "string"
      ? await WorkOrder.findByPk(workOrderOrId, { include: [{ model: Ticket, as: "ticket" }] })
      : workOrderOrId;
  if (!workOrder) throw new ApiError(404, "Work order not found");
  if (user.role === USER_ROLES.ADMIN) return workOrder;
  if (user.role === USER_ROLES.TECHNICIAN && workOrder.technicianId === user.id) return workOrder;
  if (workOrder.ticket?.requesterId === user.id) return workOrder;
  throw new ApiError(404, "Work order not found");
};

const assertCanMutateWorkOrder = async (user, workOrderOrId) => {
  const workOrder = await assertCanAccessWorkOrder(user, workOrderOrId);
  if (user.role === USER_ROLES.ADMIN) return workOrder;
  if (user.role === USER_ROLES.TECHNICIAN && workOrder.technicianId === user.id) return workOrder;
  throw new ApiError(403, "Access denied");
};

module.exports = {
  Op,
  assertCanAccessTicket,
  assertCanAccessWorkOrder,
  assertCanMutateWorkOrder,
  buildTicketScopeWhere,
  buildWorkOrderScopeWhere,
};
