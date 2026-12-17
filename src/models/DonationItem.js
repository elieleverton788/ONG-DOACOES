// Tabela de junção Donation <-> Product, com a quantidade doada
module.exports = (sequelize, T) =>
  sequelize.define('DonationItem', {
    quantity: { type: T.INTEGER, allowNull: false, validate: { min: 1 } },
  }, { tableName: 'donation_items', underscored: true, timestamps: false });
