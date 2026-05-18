const { Part, InventoryTransaction, PartUsage, WorkOrder, Supplier } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");
const { INVENTORY_TRANSACTION_TYPE } = require("../../constants/enums");

const listParts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await Part.findAndCountAll({
    limit,
    offset,
    include: [{ model: Supplier, as: "supplier" }],
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const getPartsBySupplier = asyncHandler(async (req, res) => {
  const { supplierId } = req.params;
  const parts = await Part.findAll({
    where: { supplierId },
    include: [{ model: Supplier, as: "supplier" }],
    order: [["createdAt", "DESC"]],
  });

  res.json(parts);
});

const createPart = asyncHandler(async (req, res) => {
  const part = await Part.create(req.body);
  res.status(201).json(part);
});

const updatePart = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id);
  if (!part) throw new ApiError(404, "Part not found");
  await part.update(req.body);
  res.json(part);
});

const deletePart = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id);
  if (!part) throw new ApiError(404, "Part not found");

  await part.destroy();
  res.status(204).send();
});

const getPartById = asyncHandler(async (req, res) => {
  const part = await Part.findByPk(req.params.id, {
    include: [
      { model: InventoryTransaction, as: "transactions", include: [{ model: WorkOrder, as: "workOrder" }] },
      { model: PartUsage, as: "usages", include: [{ model: WorkOrder, as: "workOrder" }] },
    ],
  });

  if (!part) throw new ApiError(404, "Part not found");
  res.json(part);
});

const receiveStock = asyncHandler(async (req, res) => {
  const { quantity, unitCost, remarks } = req.body;
  const part = await Part.findByPk(req.params.id);
  if (!part) throw new ApiError(404, "Part not found");

  const stockOnHand = part.stockOnHand + Number(quantity);
  const averageUnitCost =
    Number(unitCost) > 0 ? Number(unitCost) : Number(part.averageUnitCost || 0);

  await part.update({ stockOnHand, averageUnitCost });

  const transaction = await InventoryTransaction.create({
    partId: part.id,
    createdById: req.user.id,
    type: INVENTORY_TRANSACTION_TYPE.RECEIPT,
    quantity: Number(quantity),
    unitCost: Number(unitCost || 0),
    remarks,
  });

  res.json({ part, transaction });
});

module.exports = {
  listParts,
  getPartById,
  createPart,
  updatePart,
  deletePart,
  receiveStock,
  getPartsBySupplier,
};
