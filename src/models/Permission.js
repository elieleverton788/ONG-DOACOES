module.exports = (sequelize, T) =>
  sequelize.define('Permission', {
    code: { type: T.STRING(80), allowNull: false, unique: true },
    description: T.STRING(255),
  }, { tableName: 'permissions', underscored: true });
