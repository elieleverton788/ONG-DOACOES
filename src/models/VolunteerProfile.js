module.exports = (sequelize, T) =>
  sequelize.define('VolunteerProfile', {
    user_id: { type: T.INTEGER, allowNull: false, unique: true },
    phone: T.STRING(30),
    skills: T.TEXT,
    availability: T.STRING(255),
    start_date: T.DATEONLY,
    notes: T.TEXT,
  }, { tableName: 'volunteer_profiles', underscored: true });
