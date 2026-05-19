const { Op } = require("sequelize");

const pad = (value, size = 4) => String(value).padStart(size, "0");

const buildMonthlyPrefix = (prefix, date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${prefix}-${year}${month}`;
};

const generateDocumentCode = async ({ model, field, prefix, transaction = null }) => {
  const monthlyPrefix = buildMonthlyPrefix(prefix);
  const latest = await model.findOne({
    where: { [field]: { [Op.like]: `${monthlyPrefix}-%` } },
    order: [[field, "DESC"]],
    transaction,
  });

  const latestCode = latest?.get(field);
  const latestNumber = latestCode ? Number(latestCode.split("-").pop()) : 0;
  const nextNumber = Number.isFinite(latestNumber) ? latestNumber + 1 : 1;
  return `${monthlyPrefix}-${pad(nextNumber)}`;
};

module.exports = {
  buildMonthlyPrefix,
  generateDocumentCode,
};
