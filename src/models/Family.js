module.exports = (sequelize, T) =>
  sequelize.define('Family', {
    responsible_name: { type: T.STRING(160), allowNull: false },
    document: T.STRING(30),
    phone: T.STRING(30),
    address: T.STRING(255),
    neighborhood: T.STRING(120),
    members_count: { type: T.INTEGER, validate: { min: { args: [1], msg: 'A família deve ter ao menos 1 membro.' } } },
    notes: T.TEXT,
    active: { type: T.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'families', underscored: true });
