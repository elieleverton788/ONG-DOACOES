const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const names = [
  'Role', 'Permission', 'RolePermission', 'User', 'VolunteerProfile', 'Donor',
  'Category', 'Product', 'Donation', 'DonationItem', 'Family', 'Delivery', 'DeliveryItem',
];
const m = { sequelize };
for (const n of names) m[n] = require(`./${n}`)(sequelize, DataTypes);

const fk = (name, allowNull = true) => ({ name, allowNull });
const {
  Role, Permission, RolePermission, User, VolunteerProfile, Donor, Category,
  Product, Donation, DonationItem, Family, Delivery, DeliveryItem,
} = m;

// Papéis e permissões
Role.hasMany(User, { foreignKey: fk('role_id', false), as: 'users' });
User.belongsTo(Role, { foreignKey: fk('role_id', false), as: 'role' });
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id', otherKey: 'permission_id', as: 'permissions' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id', otherKey: 'role_id', as: 'roles' });

// Voluntário (perfil complementar do usuário)
User.hasOne(VolunteerProfile, { foreignKey: fk('user_id', false), as: 'volunteerProfile', onDelete: 'CASCADE' });
VolunteerProfile.belongsTo(User, { foreignKey: fk('user_id', false), as: 'user' });

// Produtos
Category.hasMany(Product, { foreignKey: fk('category_id'), as: 'products' });
Product.belongsTo(Category, { foreignKey: fk('category_id'), as: 'category' });

// Doações
Donor.hasMany(Donation, { foreignKey: fk('donor_id'), as: 'donations' });
Donation.belongsTo(Donor, { foreignKey: fk('donor_id'), as: 'donor' });
User.hasMany(Donation, { foreignKey: fk('user_id'), as: 'donations' });
Donation.belongsTo(User, { foreignKey: fk('user_id'), as: 'registeredBy' });
Donation.hasMany(DonationItem, { foreignKey: fk('donation_id', false), as: 'items', onDelete: 'CASCADE' });
DonationItem.belongsTo(Donation, { foreignKey: fk('donation_id', false), as: 'donation' });
Product.hasMany(DonationItem, { foreignKey: fk('product_id', false), as: 'donationItems' });
DonationItem.belongsTo(Product, { foreignKey: fk('product_id', false), as: 'product' });
Donation.belongsToMany(Product, { through: DonationItem, foreignKey: 'donation_id', otherKey: 'product_id', as: 'products' });
Product.belongsToMany(Donation, { through: DonationItem, foreignKey: 'product_id', otherKey: 'donation_id', as: 'donationsReceived' });

// Entregas
Family.hasMany(Delivery, { foreignKey: fk('family_id', false), as: 'deliveries' });
Delivery.belongsTo(Family, { foreignKey: fk('family_id', false), as: 'family' });
User.hasMany(Delivery, { foreignKey: fk('user_id'), as: 'deliveries' });
Delivery.belongsTo(User, { foreignKey: fk('user_id'), as: 'responsible' });
Delivery.hasMany(DeliveryItem, { foreignKey: fk('delivery_id', false), as: 'items', onDelete: 'CASCADE' });
DeliveryItem.belongsTo(Delivery, { foreignKey: fk('delivery_id', false), as: 'delivery' });
Product.hasMany(DeliveryItem, { foreignKey: fk('product_id', false), as: 'deliveryItems' });
DeliveryItem.belongsTo(Product, { foreignKey: fk('product_id', false), as: 'product' });
Delivery.belongsToMany(Product, { through: DeliveryItem, foreignKey: 'delivery_id', otherKey: 'product_id', as: 'products' });
Product.belongsToMany(Delivery, { through: DeliveryItem, foreignKey: 'product_id', otherKey: 'delivery_id', as: 'deliveriesMade' });

module.exports = m;
