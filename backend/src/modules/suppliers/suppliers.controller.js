const { Supplier, PurchaseInvoice } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { createAuditLog } = require("../../services/audit-log.service");

const listSuppliers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await Supplier.findAndCountAll({
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.create(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "SUPPLIER_CREATED",
    entityType: "Supplier",
    entityId: supplier.id,
    afterData: supplier.toJSON(),
    ipAddress: req.ip,
  });
  res.status(201).json(supplier);
});

const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id, {
    include: [{ model: PurchaseInvoice, as: "purchaseInvoices" }],
  });

  if (!supplier) throw new ApiError(404, "Supplier not found");
  res.json(supplier);
});

const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) throw new ApiError(404, "Supplier not found");

  const beforeData = supplier.toJSON();
  await supplier.update(req.body);
  await createAuditLog({
    actorId: req.user.id,
    action: "SUPPLIER_UPDATED",
    entityType: "Supplier",
    entityId: supplier.id,
    beforeData,
    afterData: supplier.toJSON(),
    ipAddress: req.ip,
  });
  res.json(supplier);
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) throw new ApiError(404, "Supplier not found");

  const beforeData = supplier.toJSON();
  const invoiceCount = await PurchaseInvoice.count({ where: { supplierId: supplier.id } });
  if (invoiceCount > 0) {
    await supplier.update({ isActive: false });
  } else {
    await supplier.destroy();
  }
  await createAuditLog({
    actorId: req.user.id,
    action: invoiceCount > 0 ? "SUPPLIER_ARCHIVED" : "SUPPLIER_DELETED",
    entityType: "Supplier",
    entityId: supplier.id,
    beforeData,
    afterData: invoiceCount > 0 ? supplier.toJSON() : null,
    ipAddress: req.ip,
  });
  res.status(204).send();
});

module.exports = {
  listSuppliers,
  createSupplier,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};
