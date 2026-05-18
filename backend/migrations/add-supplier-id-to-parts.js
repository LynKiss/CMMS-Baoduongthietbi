module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("parts", "supplierId", {
      type: Sequelize.UUID,
      allowNull: true,
      references: {
        model: "suppliers",
        key: "id",
      },
      onDelete: "SET NULL",
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("parts", "supplierId");
  },
};
