module.exports = (sequelize, T) =>
  sequelize.define('Donation', {
    received_at: { type: T.DATEONLY, allowNull: false, defaultValue: T.NOW },
    notes: T.TEXT,
  }, { tableName: 'donations', underscored: true });
