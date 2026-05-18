const { Supplier, PurchaseInvoice } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");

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

  await supplier.update(req.body);
  res.json(supplier);
});

const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByPk(req.params.id);
  if (!supplier) throw new ApiError(404, "Supplier not found");

  await supplier.destroy();
  res.status(204).send();
});

module.exports = {
  listSuppliers,
  createSupplier,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};
