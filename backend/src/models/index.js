const sequelize = require("../config/database");

const User = require("./user.model")(sequelize);
const Asset = require("./asset.model")(sequelize);
const Warranty = require("./warranty.model")(sequelize);
const ChecklistTemplate = require("./checklist-template.model")(sequelize);
const Schedule = require("./schedule.model")(sequelize);
const Ticket = require("./ticket.model")(sequelize);
const WorkOrder = require("./work-order.model")(sequelize);
const WorkOrderLog = require("./work-order-log.model")(sequelize);
const Part = require("./part.model")(sequelize);
const InventoryTransaction = require("./inventory-transaction.model")(sequelize);
const PartUsage = require("./part-usage.model")(sequelize);
const Attachment = require("./attachment.model")(sequelize);
const AuditLog = require("./audit-log.model")(sequelize);
const Notification = require("./notification.model")(sequelize);
const Comment = require("./comment.model")(sequelize);
const Supplier = require("./supplier.model")(sequelize);
const PurchaseInvoice = require("./purchase-invoice.model")(sequelize);
const PurchaseInvoiceDetail = require("./purchase-invoice-detail.model")(sequelize);
const MasterData = require("./master-data.model")(sequelize);

Asset.hasMany(Warranty, { foreignKey: "assetId", as: "warranties" });
Warranty.belongsTo(Asset, { foreignKey: "assetId", as: "asset" });

Asset.hasMany(Schedule, { foreignKey: "assetId", as: "schedules" });
Schedule.belongsTo(Asset, { foreignKey: "assetId", as: "asset" });
ChecklistTemplate.hasMany(Schedule, { foreignKey: "checklistTemplateId", as: "schedules" });
Schedule.belongsTo(ChecklistTemplate, { foreignKey: "checklistTemplateId", as: "checklistTemplate" });

Asset.hasMany(Ticket, { foreignKey: "assetId", as: "tickets" });
Ticket.belongsTo(Asset, { foreignKey: "assetId", as: "asset" });
User.hasMany(Ticket, { foreignKey: "requesterId", as: "requestedTickets" });
Ticket.belongsTo(User, { foreignKey: "requesterId", as: "requester" });
User.hasMany(Ticket, { foreignKey: "assignedTechnicianId", as: "assignedTickets" });
Ticket.belongsTo(User, { foreignKey: "assignedTechnicianId", as: "assignedTechnician" });

Asset.hasMany(WorkOrder, { foreignKey: "assetId", as: "workOrders" });
WorkOrder.belongsTo(Asset, { foreignKey: "assetId", as: "asset" });
Ticket.hasOne(WorkOrder, { foreignKey: "ticketId", as: "workOrder" });
WorkOrder.belongsTo(Ticket, { foreignKey: "ticketId", as: "ticket" });
Schedule.hasMany(WorkOrder, { foreignKey: "scheduleId", as: "workOrders" });
WorkOrder.belongsTo(Schedule, { foreignKey: "scheduleId", as: "schedule" });
User.hasMany(WorkOrder, { foreignKey: "technicianId", as: "assignedWorkOrders" });
WorkOrder.belongsTo(User, { foreignKey: "technicianId", as: "technician" });

WorkOrder.hasMany(WorkOrderLog, { foreignKey: "workOrderId", as: "logs" });
WorkOrderLog.belongsTo(WorkOrder, { foreignKey: "workOrderId", as: "workOrder" });
User.hasMany(WorkOrderLog, { foreignKey: "userId", as: "workOrderLogs" });
WorkOrderLog.belongsTo(User, { foreignKey: "userId", as: "user" });

Part.hasMany(PartUsage, { foreignKey: "partId", as: "usages" });
PartUsage.belongsTo(Part, { foreignKey: "partId", as: "part" });
WorkOrder.hasMany(PartUsage, { foreignKey: "workOrderId", as: "partUsages" });
PartUsage.belongsTo(WorkOrder, { foreignKey: "workOrderId", as: "workOrder" });

Part.hasMany(InventoryTransaction, { foreignKey: "partId", as: "transactions" });
InventoryTransaction.belongsTo(Part, { foreignKey: "partId", as: "part" });
WorkOrder.hasMany(InventoryTransaction, { foreignKey: "workOrderId", as: "inventoryTransactions" });
InventoryTransaction.belongsTo(WorkOrder, { foreignKey: "workOrderId", as: "workOrder" });
User.hasMany(InventoryTransaction, { foreignKey: "createdById", as: "inventoryTransactions" });
InventoryTransaction.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });

User.hasMany(Attachment, { foreignKey: "uploadedById", as: "attachments" });
Attachment.belongsTo(User, { foreignKey: "uploadedById", as: "uploadedBy" });

User.hasMany(AuditLog, { foreignKey: "actorId", as: "auditLogs" });
AuditLog.belongsTo(User, { foreignKey: "actorId", as: "actor" });

User.hasMany(Notification, { foreignKey: "recipientId", as: "notifications" });
Notification.belongsTo(User, { foreignKey: "recipientId", as: "recipient" });
User.hasMany(Notification, { foreignKey: "actorId", as: "sentNotifications" });
Notification.belongsTo(User, { foreignKey: "actorId", as: "actor" });

Ticket.hasMany(Comment, { foreignKey: "ticketId", as: "comments" });
Comment.belongsTo(Ticket, { foreignKey: "ticketId", as: "ticket" });
User.hasMany(Comment, { foreignKey: "userId", as: "comments" });
Comment.belongsTo(User, { foreignKey: "userId", as: "user" });
Comment.belongsTo(Comment, { foreignKey: "parentCommentId", as: "parentComment" });
Comment.hasMany(Comment, { foreignKey: "parentCommentId", as: "replies" });

// Supplier relationships
Supplier.hasMany(PurchaseInvoice, { foreignKey: "supplierId", as: "purchaseInvoices" });
PurchaseInvoice.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });

// PurchaseInvoice relationships
PurchaseInvoice.hasMany(PurchaseInvoiceDetail, { foreignKey: "purchaseInvoiceId", as: "details" });
PurchaseInvoiceDetail.belongsTo(PurchaseInvoice, { foreignKey: "purchaseInvoiceId", as: "purchaseInvoice" });

// PurchaseInvoiceDetail and Part relationships
Part.hasMany(PurchaseInvoiceDetail, { foreignKey: "partId", as: "purchaseInvoiceDetails" });
PurchaseInvoiceDetail.belongsTo(Part, { foreignKey: "partId", as: "part" });

// User - PurchaseInvoice relationships
User.hasMany(PurchaseInvoice, { foreignKey: "confirmedBy", as: "confirmedPurchaseInvoices" });
PurchaseInvoice.belongsTo(User, { foreignKey: "confirmedBy", as: "confirmedByUser" });

// Supplier - Part relationships
Supplier.hasMany(Part, { foreignKey: "supplierId", as: "parts" });
Part.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });

module.exports = {
  sequelize,
  User,
  Asset,
  Warranty,
  ChecklistTemplate,
  Schedule,
  Ticket,
  WorkOrder,
  WorkOrderLog,
  Part,
  InventoryTransaction,
  PartUsage,
  Attachment,
  AuditLog,
  Notification,
  Comment,
  Supplier,
  PurchaseInvoice,
  PurchaseInvoiceDetail,
  MasterData,
};
