const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const env = require("../../config/env");
const authService = require("./auth.service");

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const result = await authService.login({ email, password });
  res.json(result);
});

const register = asyncHandler(async (req, res) => {
  if (!env.security.allowPublicRegister) {
    throw new ApiError(403, "Public registration is disabled");
  }

  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email and password are required");
  }

  const result = await authService.register({ name, email, password, phone });
  res.status(201).json(result);
});

const me = asyncHandler(async (req, res) => {
  res.json(req.user);
});

module.exports = {
  login,
  register,
  me,
};
