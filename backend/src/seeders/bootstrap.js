const { User, ChecklistTemplate } = require("../models");
const env = require("../config/env");
const { USER_ROLES } = require("../constants/enums");

const bootstrapData = async () => {
  const [admin] = await User.scope("withPassword").findOrCreate({
    where: { email: env.defaultAdmin.email },
    defaults: {
      name: env.defaultAdmin.name,
      email: env.defaultAdmin.email,
      passwordHash: env.defaultAdmin.password,
      role: USER_ROLES.ADMIN,
    },
  });

  await ChecklistTemplate.findOrCreate({
    where: { name: "Danh sách kiểm tra bảo trì mặc định" },
    defaults: {
      description: "Mẫu checklist bảo trì định kỳ cơ bản",
      items: [
        { key: "visual_inspection", label: "Kiểm tra ngoại quan", required: true },
        { key: "lubrication", label: "Kiểm tra bôi trơn", required: true },
        { key: "safety_check", label: "Kiểm tra thiết bị an toàn", required: true },
      ],
    },
  });

  return admin;
};

module.exports = {
  bootstrapData,
};
