const { PurchaseInvoice, PurchaseInvoiceDetail, Part, Supplier, User } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { PURCHASE_INVOICE_STATUS } = require("../../constants/enums");

const listPurchaseInvoices = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await PurchaseInvoice.findAndCountAll({
    limit,
    offset,
    include: [
      { model: Supplier, as: "supplier" },
      { model: User, as: "confirmedByUser" },
      { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
    ],
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createPurchaseInvoice = asyncHandler(async (req, res) => {
  const { supplierId, invoiceNumber, invoiceDate, expectedDeliveryDate, notes, details } = req.body;

  const supplier = await Supplier.findByPk(supplierId);
  if (!supplier) throw new ApiError(404, "Supplier not found");

  let totalAmount = 0;
  if (details && details.length > 0) {
    totalAmount = details.reduce((sum, detail) => sum + detail.totalPrice, 0);
  }

  const purchaseInvoice = await PurchaseInvoice.create({
    supplierId,
    invoiceNumber,
    invoiceDate,
    expectedDeliveryDate,
    notes,
    totalAmount,
    status: PURCHASE_INVOICE_STATUS.PENDING,
  });

  // Create details
  if (details && details.length > 0) {
    const detailsWithInvoiceId = details.map((detail) => ({
      ...detail,
      purchaseInvoiceId: purchaseInvoice.id,
    }));
    await PurchaseInvoiceDetail.bulkCreate(detailsWithInvoiceId);
  }

  const result = await PurchaseInvoice.findByPk(purchaseInvoice.id, {
    include: [
      { model: Supplier, as: "supplier" },
      { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
    ],
  });

  res.status(201).json(result);
});

const getPurchaseInvoiceById = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id, {
    include: [
      { model: Supplier, as: "supplier" },
      { model: User, as: "confirmedByUser" },
      { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
    ],
  });

  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");
  res.json(purchaseInvoice);
});

const updatePurchaseInvoice = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id);
  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");

  if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
    throw new ApiError(400, "Cannot update confirmed invoice");
  }

  const { details, ...invoiceData } = req.body;

  await purchaseInvoice.update(invoiceData);

  // Update details if provided
  if (details && details.length > 0) {
    await PurchaseInvoiceDetail.destroy({ where: { purchaseInvoiceId: purchaseInvoice.id } });
    const detailsWithInvoiceId = details.map((detail) => ({
      ...detail,
      purchaseInvoiceId: purchaseInvoice.id,
    }));
    await PurchaseInvoiceDetail.bulkCreate(detailsWithInvoiceId);
  }

  const result = await PurchaseInvoice.findByPk(purchaseInvoice.id, {
    include: [
      { model: Supplier, as: "supplier" },
      { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
    ],
  });

  res.json(result);
});

const confirmPurchaseInvoice = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id, {
    include: [{ model: PurchaseInvoiceDetail, as: "details" }],
  });

  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");

  if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
    throw new ApiError(400, "Invoice already confirmed");
  }

  if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CANCELLED) {
    throw new ApiError(400, "Cannot confirm cancelled invoice");
  }

  // Update part stock and cost based on invoice details
  for (const detail of purchaseInvoice.details) {
    const part = await Part.findByPk(detail.partId);
    if (!part) throw new ApiError(404, `Part ${detail.partId} not found`);

    const newStockOnHand = part.stockOnHand + detail.quantity;
    const newAverageUnitCost = detail.unitPrice;

    await part.update({
      stockOnHand: newStockOnHand,
      averageUnitCost: newAverageUnitCost,
    });
  }

  // Update invoice status
  await purchaseInvoice.update({
    status: PURCHASE_INVOICE_STATUS.CONFIRMED,
    confirmedBy: req.user.id,
    confirmedAt: new Date(),
  });

  const result = await PurchaseInvoice.findByPk(purchaseInvoice.id, {
    include: [
      { model: Supplier, as: "supplier" },
      { model: User, as: "confirmedByUser" },
      { model: PurchaseInvoiceDetail, as: "details", include: [{ model: Part, as: "part" }] },
    ],
  });

  res.json(result);
});

const deletePurchaseInvoice = asyncHandler(async (req, res) => {
  const purchaseInvoice = await PurchaseInvoice.findByPk(req.params.id);
  if (!purchaseInvoice) throw new ApiError(404, "Purchase invoice not found");

  if (purchaseInvoice.status === PURCHASE_INVOICE_STATUS.CONFIRMED) {
    throw new ApiError(400, "Cannot delete confirmed invoice");
  }

  await purchaseInvoice.destroy();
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
