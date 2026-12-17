// Tabela de junção Delivery <-> Product, com a quantidade separada/entregue
module.exports = (sequelize, T) =>
  sequelize.define('DeliveryItem', {
    quantity: { type: T.INTEGER, allowNull: false, validate: { min: 1 } },
  }, { tableName: 'delivery_items', underscored: true, timestamps: false });
