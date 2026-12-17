const bcrypt = require('bcryptjs');

// Recursos que possuem permissões "<recurso>.view" e "<recurso>.manage"
const PERMISSION_RESOURCES = {
  users: 'Usuários',
  roles: 'Papéis e permissões',
  volunteers: 'Voluntários',
  donors: 'Doadores',
  categories: 'Categorias',
  products: 'Produtos e estoque',
  donations: 'Doações',
  families: 'Famílias',
  deliveries: 'Entregas',
};

const UNITS = ['un', 'kg', 'g', 'L', 'ml', 'cx', 'pct', 'par'].map((u) => ({ value: u, label: u }));

// Cada item descreve um CRUD genérico (listagem, detalhe, cadastro, edição e exclusão)
const resources = [
  {
    key: 'users', model: 'User', permission: 'users', path: 'usuarios',
    singular: 'Usuário', plural: 'Usuários', search: ['name', 'email'],
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, list: true },
      { name: 'email', label: 'E-mail', type: 'email', required: true, list: true },
      { name: 'password', label: 'Senha', type: 'password', required: true, minLength: 6, noList: true, noShow: true,
        help: 'Mínimo de 6 caracteres. Na edição, deixe em branco para manter a senha atual.' },
      { name: 'role_id', label: 'Papel', type: 'ref', model: 'Role', as: 'role', display: 'name', required: true, list: true },
      { name: 'active', label: 'Ativo', type: 'checkbox', default: true, list: true },
    ],
    transform: async (data) => {
      if (data.email) data.email = data.email.toLowerCase();
      if (data.password) data.password_hash = await bcrypt.hash(data.password, 10);
      delete data.password;
    },
    canDelete: (item, req) => (item.id === req.user.id ? 'Você não pode excluir o próprio usuário.' : null),
  },
  {
    key: 'roles', model: 'Role', permission: 'roles', path: 'papeis',
    singular: 'Papel', plural: 'Papéis e permissões', search: ['name'],
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, list: true },
      { name: 'description', label: 'Descrição', type: 'text', list: true },
      { name: 'permissionIds', label: 'Permissões', type: 'multiref', model: 'Permission', as: 'permissions',
        display: 'description', orderBy: 'code', noList: true },
    ],
  },
  {
    key: 'volunteers', model: 'VolunteerProfile', permission: 'volunteers', path: 'voluntarios',
    singular: 'Perfil de voluntário', plural: 'Voluntários', search: ['phone'],
    fields: [
      { name: 'user_id', label: 'Usuário', type: 'ref', model: 'User', as: 'user', display: 'name', required: true, list: true },
      { name: 'phone', label: 'Telefone', type: 'text', list: true },
      { name: 'availability', label: 'Disponibilidade', type: 'text', list: true, help: 'Ex.: sábados pela manhã' },
      { name: 'start_date', label: 'Início como voluntário', type: 'date' },
      { name: 'skills', label: 'Habilidades', type: 'textarea' },
      { name: 'notes', label: 'Observações', type: 'textarea' },
    ],
  },
  {
    key: 'donors', model: 'Donor', permission: 'donors', path: 'doadores',
    singular: 'Doador', plural: 'Doadores', search: ['name', 'document', 'email'],
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, list: true },
      { name: 'type', label: 'Tipo', type: 'select', required: true, list: true, default: 'pessoa',
        options: [{ value: 'pessoa', label: 'Pessoa física' }, { value: 'instituicao', label: 'Instituição' }] },
      { name: 'document', label: 'CPF/CNPJ', type: 'text', list: true },
      { name: 'email', label: 'E-mail', type: 'email', list: true },
      { name: 'phone', label: 'Telefone', type: 'text' },
      { name: 'address', label: 'Endereço', type: 'text' },
      { name: 'notes', label: 'Observações', type: 'textarea' },
    ],
  },
  {
    key: 'categories', model: 'Category', permission: 'categories', path: 'categorias',
    singular: 'Categoria', plural: 'Categorias', search: ['name'],
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, list: true },
      { name: 'description', label: 'Descrição', type: 'text', list: true },
    ],
  },
  {
    key: 'products', model: 'Product', permission: 'products', path: 'produtos',
    singular: 'Produto', plural: 'Produtos e estoque', search: ['name'],
    fields: [
      { name: 'name', label: 'Nome', type: 'text', required: true, list: true },
      { name: 'category_id', label: 'Categoria', type: 'ref', model: 'Category', as: 'category', display: 'name', list: true },
      { name: 'unit', label: 'Unidade', type: 'select', required: true, default: 'un', options: UNITS, list: true },
      { name: 'stock', label: 'Estoque atual', type: 'number', required: true, min: 0, default: 0, list: true,
        help: 'O estoque é atualizado por doações e entregas. Edite aqui apenas para ajustes de inventário.' },
      { name: 'min_stock', label: 'Estoque mínimo', type: 'number', required: true, min: 0, default: 0,
        help: 'Abaixo ou igual a este valor, o produto aparece como "estoque baixo" no dashboard.' },
      { name: 'description', label: 'Descrição', type: 'textarea' },
    ],
  },
  {
    key: 'families', model: 'Family', permission: 'families', path: 'familias',
    singular: 'Família', plural: 'Famílias', search: ['responsible_name', 'document', 'neighborhood'],
    fields: [
      { name: 'responsible_name', label: 'Responsável', type: 'text', required: true, list: true },
      { name: 'document', label: 'CPF', type: 'text' },
      { name: 'phone', label: 'Telefone', type: 'text', list: true },
      { name: 'neighborhood', label: 'Bairro', type: 'text', list: true },
      { name: 'address', label: 'Endereço', type: 'text' },
      { name: 'members_count', label: 'Nº de membros', type: 'number', min: 1, list: true },
      { name: 'active', label: 'Ativa', type: 'checkbox', default: true, list: true },
      { name: 'notes', label: 'Observações', type: 'textarea' },
    ],
  },
];

module.exports = { resources, PERMISSION_RESOURCES };
