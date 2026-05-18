const jwt = require("jsonwebtoken");
const env = require("../../config/env");
const ApiError = require("../../utils/api-error");
const { User } = require("../../models");

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });

const buildAuthResponse = async (user) => ({
  token: signToken(user),
  user: await User.findByPk(user.id),
});

const login = async ({ email, password }) => {
  const user = await User.scope("withPassword").findOne({ where: { email } });

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  return buildAuthResponse(user);
};

const register = async ({ name, email, password, phone = null }) => {
  const existedUser = await User.findOne({ where: { email } });
  if (existedUser) {
    throw new ApiError(409, "Email already exists");
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    phone,
  });

  return buildAuthResponse(user);
};

module.exports = {
  login,
  register,
};
