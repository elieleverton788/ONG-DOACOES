module.exports = (sequelize, T) =>
  sequelize.define('Role', {
    name: { type: T.STRING(60), allowNull: false, unique: true },
    description: T.STRING(255),
  }, { tableName: 'roles', underscored: true });
