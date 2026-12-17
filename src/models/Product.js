module.exports = (sequelize, T) =>
  sequelize.define('Product', {
    name: { type: T.STRING(160), allowNull: false },
    description: T.TEXT,
    unit: { type: T.STRING(20), allowNull: false, defaultValue: 'un' },
    stock: { type: T.INTEGER, allowNull: false, defaultValue: 0, validate: { min: { args: [0], msg: 'O estoque não pode ser negativo.' } } },
    min_stock: { type: T.INTEGER, allowNull: false, defaultValue: 0, validate: { min: { args: [0], msg: 'O estoque mínimo não pode ser negativo.' } } },
  }, { tableName: 'products', underscored: true });
