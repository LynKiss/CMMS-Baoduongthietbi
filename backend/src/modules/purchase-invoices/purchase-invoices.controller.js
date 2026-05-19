const {
  sequelize,
  PurchaseInvoice,
  PurchaseInvoiceDetail,
  Part,
  Supplier,
  User,
  InventoryTransaction,
} = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { INVENTORY_TRANSACTION_TYPE, PURCHASE_INVOICE_STATUS } = require("../../constants/enums");
const { calculateWeightedAverageCost } = require("../../domain/cmms-rules");
const { createAuditLog } = require("../../services/audit-log.service");
const { generateDocumentCode } = require("../../utils/sequence");

const invoiceInclude = [
  { model: Supplier, as: "supplier" },
  { model: User, as: "confirmedByUser" },
  { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
];

const normalizeDetails = (details = []) => {
  if (!Array.isArray(details) || details.length === 0) {
    throw new ApiError(400, "At least one invoice detail line is required");
  }

  return details.map((detail) => {
    const quantity = Number(detail.quantity);
    const unitPrice = Number(detail.unitPrice);
    if (!detail.partId) throw new ApiError(400, "Part is required");
    if (!Number.isFinite(quantity) || quantity <= 0) throw new ApiError(400, "Quantity must be greater than 0");
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new ApiError(400, "Unit price must be greater than or equal to 0");
    }

    return {
      partId: detail.partId,
      quantity,
      unitPrice,
      totalPrice: Number((quantity * unitPrice).toFixed(2)),
      quantityReceived: Number(detail.quantityReceived || 0),
    };
  });
};

const listPurchaseInvoices = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await PurchaseInvoice.findAndCountAll({
    limit,
    offset,
    include: invoiceInclude,
    distinct: true,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createPurchaseInvoice = asyncHandler(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const { supplierId, invoiceNumber, invoiceDate, expectedDeliveryDate, notes } = req.body;
    const details = normalizeDetails(req.body.details);

    const supplier = await Supplier.findByPk(supplierId, { transaction });
    if (!supplier || !supplier.isActive) throw new ApiError(404, "Supplier not found");

    const totalAmount = details.reduce((sum, detail) => sum + detail.totalPrice, 0);
    const purchaseInvoice = await PurchaseInvoice.create(
      {
        supplierId,
        invoiceNumber:
          invoiceNumber || (await generateDocumentCode({ model: PurchaseInvoice, field: "invoiceNumber", prefix: "PI", transaction })),
        invoiceDate,
        expectedDeliveryDate,
        notes,
        totalAmount,
        status: PURCHASE_INVOICE_STATUS.PENDING,
      },
      { transaction }
    );

    await PurchaseInvoiceDetail.bulkCreate(
      details.map((detail) => ({ ...detail, purchaseInvoiceId: purchaseInvoice.id })),
      { transaction }
    );

    await createAuditLog({
      actorId: req.user.id,
      action: "PURCHASE_INVOICE_CREATED",
      entityType: "PurchaseInvoice",
      entityId: purchaseInvoice.id,
      afterData: { ...purchaseInvoice.toJSON(), details },
      ipAddress: req.ip,
    });

    return purchaseInvoice;
  });

  const payload = await PurchaseInvoice.findByPk(result.id, { include: invoiceInclude });
  res.status(201).json(payload);
});

const getPurchaseInvoiceById = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id, { include: invoiceInclude });
  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");
  res.json(purchaseInvoice);
});

const updatePurchaseInvoice = asyncHandler(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");
    if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
      throw new ApiError(400, "Cannot update confirmed invoice");
    }

    const beforeData = purchaseInvoice.toJSON();
    const { details, ...invoiceData } = req.body;
    await purchaseInvoice.update(invoiceData, { transaction });

    let normalizedDetails = null;
    if (details !== undefined) {
      normalizedDetails = normalizeDetails(details);
      await PurchaseInvoiceDetail.destroy({ where: { purchaseInvoiceId: purchaseInvoice.id }, transaction });
      await PurchaseInvoiceDetail.bulkCreate(
        normalizedDetails.map((detail) => ({ ...detail, purchaseInvoiceId: purchaseInvoice.id })),
        { transaction }
      );
      await purchaseInvoice.update(
        { totalAmount: normalizedDetails.reduce((sum, detail) => sum + detail.totalPrice, 0) },
        { transaction }
      );
    }

    await createAuditLog({
      actorId: req.user.id,
      action: "PURCHASE_INVOICE_UPDATED",
      entityType: "PurchaseInvoice",
      entityId: purchaseInvoice.id,
      beforeData,
      afterData: { ...purchaseInvoice.toJSON(), details: normalizedDetails },
      ipAddress: req.ip,
    });

    return purchaseInvoice;
  });

  const payload = await PurchaseInvoice.findByPk(result.id, { include: invoiceInclude });
  res.json(payload);
});

const confirmPurchaseInvoice = asyncHandler(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id, {
      include: [{ model: PurchaseInvoiceDetail, as: "details" }],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");
    if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
      throw new ApiError(400, "Invoice already confirmed");
    }
    if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CANCELLED) {
      throw new ApiError(400, "Cannot confirm cancelled invoice");
    }
    if (!purchaseInvoice.details?.length) {
      throw new ApiError(400, "Invoice has no details");
    }

    const beforeData = purchaseInvoice.toJSON();
    for (const detail of purchaseInvoice.details) {
      const part = await Part.findByPk(detail.partId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!part || !part.isActive) throw new ApiError(404, `Part ${detail.partId} not found`);

      const quantity = Number(detail.quantity);
      const unitCost = Number(detail.unitPrice);
      const averageUnitCost = calculateWeightedAverageCost({
        currentQuantity: part.stockOnHand,
        currentAverageCost: part.averageUnitCost,
        receiveQuantity: quantity,
        receiveUnitCost: unitCost,
      });

      await part.update(
        {
          stockOnHand: Number(part.stockOnHand || 0) + quantity,
          averageUnitCost,
        },
        { transaction }
      );

      await detail.update({ quantityReceived: quantity }, { transaction });

      await InventoryTransaction.create(
        {
          partId: part.id,
          createdById: req.user.id,
          type: INVENTORY_TRANSACTION_TYPE.RECEIPT,
          quantity,
          unitCost,
          remarks: `Receipt from invoice ${purchaseInvoice.invoiceNumber}`,
        },
        { transaction }
      );
    }

    await purchaseInvoice.update(
      {
        status: PURCHASE_INVOICE_STATUS.CONFIRMED,
        actualDeliveryDate: req.body.actualDeliveryDate || new Date().toISOString().slice(0, 10),
        confirmedBy: req.user.id,
        confirmedAt: new Date(),
      },
      { transaction }
    );

    await createAuditLog({
      actorId: req.user.id,
      action: "PURCHASE_INVOICE_CONFIRMED",
      entityType: "PurchaseInvoice",
      entityId: purchaseInvoice.id,
      beforeData,
      afterData: purchaseInvoice.toJSON(),
      ipAddress: req.ip,
    });

    return purchaseInvoice;
  });

  const payload = await PurchaseInvoice.findByPk(result.id, { include: invoiceInclude });
  res.json(payload);
});

const deletePurchaseInvoice = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id);
  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");
  if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
    throw new ApiError(400, "Cannot delete confirmed invoice");
  }

  const beforeData = purchaseInvoice.toJSON();
  await purchaseInvoice.update({ status: PURCHASE_INVOICE_STATUS.CANCELLED });
  await createAuditLog({
    actorId: req.user.id,
    action: "PURCHASE_INVOICE_CANCELLED",
    entityType: "PurchaseInvoice",
    entityId: purchaseInvoice.id,
    beforeData,
    afterData: purchaseInvoice.toJSON(),
    ipAddress: req.ip,
  });

  res.status(204).send();
});

module.exports = {
  listPurchaseInvoices,
  createPurchaseInvoice,
  getPurchaseInvoiceById,
  updatePurchaseInvoice,
  confirmPurchaseInvoice,
  deletePurchaseInvoice,
};
