const { User } = require("../../models");
const asyncHandler = require("../../utils/async-handler");
const ApiError = require("../../utils/api-error");
const { getPagination, toPageResponse } = require("../../utils/pagination");

const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const result = await User.findAndCountAll({
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  res.json(toPageResponse({ ...result, page, limit }));
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;
  if (!name || !email || !password || !role) {
    throw new ApiError(400, "Name, email, password and role are required");
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role,
    phone,
  });

  res.status(201).json(user);
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.scope("withPassword").findByPk(req.params.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { name, email, password, role, phone, isActive } = req.body;

  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (role !== undefined) user.role = role;
  if (phone !== undefined) user.phone = phone;
  if (isActive !== undefined) user.isActive = isActive;
  if (password) user.passwordHash = password;

  await user.save();

  const updatedUser = await User.findByPk(user.id);
  res.json(updatedUser);
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await User.scope("withPassword").findByPk(req.user.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { name, phone, jobTitle, notifyInApp, notifyEmail, notifyAssignment, notifySchedule } = req.body;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (jobTitle !== undefined) user.jobTitle = jobTitle;
  if (notifyInApp !== undefined) user.notifyInApp = notifyInApp;
  if (notifyEmail !== undefined) user.notifyEmail = notifyEmail;
  if (notifyAssignment !== undefined) user.notifyAssignment = notifyAssignment;
  if (notifySchedule !== undefined) user.notifySchedule = notifySchedule;

  await user.save();

  const updatedUser = await User.findByPk(user.id);
  res.json(updatedUser);
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.scope("withPassword").findByPk(req.user.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current password and new password are required");
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, "Current password is incorrect");
  }

  user.passwordHash = newPassword;
  await user.save();

  res.json({ message: "Password changed successfully" });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  await user.destroy();
  res.status(204).send();
});

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  updateMyProfile,
  changePassword,
};
