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
    where: { name: "Default PM Checklist" },
    defaults: {
      description: "Basic preventive maintenance template",
      items: [
        { key: "visual_inspection", label: "Visual inspection", required: true },
        { key: "lubrication", label: "Lubrication check", required: true },
        { key: "safety_check", label: "Safety device inspection", required: true },
      ],
    },
  });

  return admin;
};

module.exports = {
  bootstrapData,
};
