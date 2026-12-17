module.exports = (sequelize, T) =>
  sequelize.define('Donor', {
    name: { type: T.STRING(160), allowNull: false },
    type: {
      type: T.STRING(20), allowNull: false, defaultValue: 'pessoa',
      validate: { isIn: { args: [['pessoa', 'instituicao']], msg: 'Tipo de doador inválido.' } },
    },
    document: T.STRING(30),
    email: { type: T.STRING(160), validate: { isEmail: { msg: 'E-mail do doador inválido.' } } },
    phone: T.STRING(30),
    address: T.STRING(255),
    notes: T.TEXT,
  }, { tableName: 'donors', underscored: true });
