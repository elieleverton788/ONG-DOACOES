const bcrypt = require('bcryptjs');

module.exports = (sequelize, T) => {
  const User = sequelize.define('User', {
    name: { type: T.STRING(120), allowNull: false },
    email: {
      type: T.STRING(160), allowNull: false, unique: true,
      validate: { isEmail: { msg: 'E-mail inválido.' } },
    },
    password_hash: { type: T.STRING(100), allowNull: false },
    active: { type: T.BOOLEAN, allowNull: false, defaultValue: true },
  }, { tableName: 'users', underscored: true });

  User.prototype.checkPassword = function (plain) {
    return bcrypt.compare(plain, this.password_hash);
  };
  return User;
};
