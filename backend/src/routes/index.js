const express = require("express");
const { healthCheck } = require("../controllers/health.controller");
const authController = require("../modules/auth/auth.controller");
const usersController = require("../modules/auth/users.controller");
const assetsController = require("../modules/assets/assets.controller");
const attachmentsController = require("../modules/attachments/attachments.controller");
const ticketsController = require("../modules/tickets/tickets.controller");
const workOrdersController = require("../modules/work-orders/work-orders.controller");
const partsController = require("../modules/parts/parts.controller");
const schedulesController = require("../modules/schedules/schedules.controller");
const reportsController = require("../modules/reports/reports.controller");
const notificationsController = require("../modules/notifications/notifications.controller");
const commentsController = require("../modules/comments/comments.controller");
const suppliersController = require("../modules/suppliers/suppliers.controller");
const purchaseInvoicesController = require("../modules/purchase-invoices/purchase-invoices.controller");
const masterDataController = require("../modules/master-data/master-data.controller");
const { authenticate, authorize } = require("../middlewares/auth");
const { validateBody } = require("../middlewares/validate");
const { USER_ROLES } = require("../constants/enums");

const router = express.Router();

router.get("/health", healthCheck);

router.post("/auth/login", validateBody({ email: "string", password: "string" }), authController.login);
router.post(
  "/auth/register",
  validateBody({ name: "string", email: "string", password: "string", phone: "optionalString" }),
  authController.register
);
router.get("/auth/me", authenticate, authController.me);
router.get("/users", authenticate, authorize(USER_ROLES.ADMIN), usersController.listUsers);
router.post("/users", authenticate, authorize(USER_ROLES.ADMIN), usersController.createUser);
router.patch("/users/:id", authenticate, authorize(USER_ROLES.ADMIN), usersController.updateUser);
router.delete("/users/:id", authenticate, authorize(USER_ROLES.ADMIN), usersController.deleteUser);

router.get("/assets", authenticate, assetsController.listAssets);
router.get("/assets/:id", authenticate, assetsController.getAssetById);
router.post("/assets", authenticate, authorize(USER_ROLES.ADMIN), assetsController.createAsset);
router.patch("/assets/:id", authenticate, authorize(USER_ROLES.ADMIN), assetsController.updateAsset);
router.delete("/assets/:id", authenticate, authorize(USER_ROLES.ADMIN), assetsController.deleteAsset);

router.get("/tickets", authenticate, ticketsController.listTickets);
router.get("/tickets/:id", authenticate, ticketsController.getTicketById);
router.post(
  "/tickets",
  authenticate,
  authorize(USER_ROLES.USER, USER_ROLES.ADMIN),
  validateBody({ assetId: "uuid", title: "string", description: "string", priority: "string" }),
  ticketsController.createTicket
);
router.patch(
  "/tickets/:id/assign",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateBody({ assignedTechnicianId: "uuid" }),
  ticketsController.assignTicket
);
router.post(
  "/tickets/:id/work-order",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  ticketsController.createCorrectiveWorkOrder
);

router.get("/work-orders", authenticate, workOrdersController.listWorkOrders);
router.get("/work-orders/:id", authenticate, workOrdersController.getWorkOrderById);
router.patch(
  "/work-orders/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.updateWorkOrder
);
router.post(
  "/work-orders/:id/start",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.startWorkOrder
);
router.post(
  "/work-orders/:id/complete",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.completeWorkOrder
);
router.post(
  "/work-orders/:id/verify",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  workOrdersController.verifyWorkOrder
);
router.post(
  "/work-orders/:id/close",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  workOrdersController.closeWorkOrder
);
router.post(
  "/work-orders/:id/cancel",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  workOrdersController.cancelWorkOrder
);
router.post(
  "/work-orders/:id/logs",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.addRepairLog
);
router.patch(
  "/work-orders/:id/logs/:logId",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.updateRepairLog
);
router.delete(
  "/work-orders/:id/logs/:logId",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.deleteRepairLog
);
router.post(
  "/work-orders/:id/parts",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.addPartUsage
);
router.post(
  "/work-orders/:id/parts/bulk",
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.TECHNICIAN),
  workOrdersController.bulkAddPartUsage
);

router.get("/parts", authenticate, partsController.listParts);
router.get("/parts/suppliers/:supplierId", authenticate, partsController.getPartsBySupplier);
router.get("/parts/:id", authenticate, partsController.getPartById);
router.post("/parts", authenticate, authorize(USER_ROLES.ADMIN), partsController.createPart);
router.patch("/parts/:id", authenticate, authorize(USER_ROLES.ADMIN), partsController.updatePart);
router.delete("/parts/:id", authenticate, authorize(USER_ROLES.ADMIN), partsController.deletePart);
router.post(
  "/parts/:id/receive",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateBody({ quantity: "positiveNumber", unitCost: "nonNegativeNumber", remarks: "optionalString" }),
  partsController.receiveStock
);

router.get("/attachments", authenticate, attachmentsController.listAttachments);
router.post("/attachments", authenticate, attachmentsController.createAttachment);

router.get("/schedules", authenticate, schedulesController.listSchedules);
router.get("/schedules/:id", authenticate, schedulesController.getScheduleById);
router.post(
  "/schedules",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateBody({
    assetId: "uuid",
    title: "string",
    scheduleType: "string",
    frequencyValue: "positiveNumber",
    frequencyUnit: "string",
  }),
  schedulesController.createSchedule
);
router.post(
  "/schedules/:id/generate-work-order",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  schedulesController.generatePmWorkOrder
);

router.get(
  "/reports/operational-summary",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  reportsController.getOperationalSummary
);
router.get(
  "/reports/dashboard-metrics",
  authenticate,
  reportsController.getDashboardMetrics
);
router.get(
  "/reports/technician/:id/performance",
  authenticate,
  reportsController.getTechnicianPerformance
);

// Profile routes (for current user)
router.get("/profile", authenticate, authController.me);
router.patch("/profile", authenticate, usersController.updateMyProfile);
router.post("/profile/change-password", authenticate, usersController.changePassword);

// Notification routes
router.get("/notifications", authenticate, notificationsController.listNotifications);
router.get("/notifications/unread-count", authenticate, notificationsController.getUnreadNotificationCount);
router.patch("/notifications/:id/read", authenticate, notificationsController.markNotificationAsRead);
router.patch("/notifications/read-all", authenticate, notificationsController.markAllNotificationsAsRead);

// Comment routes
router.get("/tickets/:ticketId/comments", authenticate, commentsController.getTicketComments);
router.post("/tickets/:ticketId/comments", authenticate, commentsController.createComment);
router.patch("/comments/:commentId", authenticate, commentsController.updateComment);
router.delete("/comments/:commentId", authenticate, commentsController.deleteComment);

// Supplier routes
router.get("/suppliers", authenticate, suppliersController.listSuppliers);
router.get("/suppliers/:id", authenticate, suppliersController.getSupplierById);
router.post("/suppliers", authenticate, authorize(USER_ROLES.ADMIN), suppliersController.createSupplier);
router.patch("/suppliers/:id", authenticate, authorize(USER_ROLES.ADMIN), suppliersController.updateSupplier);
router.delete("/suppliers/:id", authenticate, authorize(USER_ROLES.ADMIN), suppliersController.deleteSupplier);

// Purchase Invoice routes
router.get("/purchase-invoices", authenticate, purchaseInvoicesController.listPurchaseInvoices);
router.get("/purchase-invoices/:id", authenticate, purchaseInvoicesController.getPurchaseInvoiceById);
router.post(
  "/purchase-invoices",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateBody({
    supplierId: "uuid",
    invoiceDate: "string",
    invoiceNumber: "optionalString",
    details: "array",
  }),
  purchaseInvoicesController.createPurchaseInvoice
);
router.patch("/purchase-invoices/:id", authenticate, authorize(USER_ROLES.ADMIN), purchaseInvoicesController.updatePurchaseInvoice);
router.post("/purchase-invoices/:id/confirm", authenticate, authorize(USER_ROLES.ADMIN), purchaseInvoicesController.confirmPurchaseInvoice);
router.delete("/purchase-invoices/:id", authenticate, authorize(USER_ROLES.ADMIN), purchaseInvoicesController.deletePurchaseInvoice);

router.get("/master-data", authenticate, masterDataController.listMasterData);
router.post("/master-data", authenticate, authorize(USER_ROLES.ADMIN), masterDataController.createMasterData);
router.patch("/master-data/:id", authenticate, authorize(USER_ROLES.ADMIN), masterDataController.updateMasterData);

module.exports = router;
