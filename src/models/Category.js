module.exports = (sequelize, T) =>
  sequelize.define('Category', {
    name: { type: T.STRING(100), allowNull: false, unique: true },
    description: T.STRING(255),
  }, { tableName: 'categories', underscored: true });
