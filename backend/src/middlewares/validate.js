const ApiError = require("../utils/api-error");

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const validators = {
  string: (value) => typeof value === "string" && value.trim().length > 0,
  optionalString: (value) => value === undefined || value === null || typeof value === "string",
  number: (value) => Number.isFinite(Number(value)),
  positiveNumber: (value) => Number.isFinite(Number(value)) && Number(value) > 0,
  nonNegativeNumber: (value) => Number.isFinite(Number(value)) && Number(value) >= 0,
  uuid: (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
  optionalUuid: (value) => value === undefined || value === null || validators.uuid(value),
  array: (value) => Array.isArray(value),
  boolean: (value) => typeof value === "boolean",
  optionalBoolean: (value) => value === undefined || typeof value === "boolean",
};

const validateBody = (schema) => (req, res, next) => {
  if (!isObject(req.body)) return next(new ApiError(400, "Request body must be an object"));

  const errors = [];
  for (const [field, rule] of Object.entries(schema)) {
    const rules = Array.isArray(rule) ? rule : [rule];
    const value = req.body[field];
    const valid = rules.some((item) => {
      if (typeof item === "function") return item(value, req.body);
      return validators[item]?.(value);
    });
    if (!valid) errors.push({ field, rule: rules.map(String).join("|") });
  }

  if (errors.length > 0) {
    return next(new ApiError(400, "Validation failed", errors));
  }
  return next();
};

module.exports = {
  validateBody,
  validators,
};
