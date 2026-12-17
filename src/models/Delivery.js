module.exports = (sequelize, T) =>
  sequelize.define('Delivery', {
    scheduled_at: { type: T.DATEONLY, allowNull: false, defaultValue: T.NOW },
    delivered_at: T.DATE,
    status: {
      type: T.STRING(20), allowNull: false, defaultValue: 'separada',
      validate: { isIn: [['separada', 'entregue', 'cancelada']] },
    },
    notes: T.TEXT,
  }, { tableName: 'deliveries', underscored: true });
