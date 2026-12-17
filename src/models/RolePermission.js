// Tabela de junção Role <-> Permission (muitos-para-muitos)
module.exports = (sequelize, T) =>
  sequelize.define('RolePermission', {}, { tableName: 'role_permissions', underscored: true, timestamps: false });
