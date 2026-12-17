import { useState } from 'react';
import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { STATUS } from './api.js';

export function Layout() {
  const { user, loading, error, can, logout } = useAuth();
  const [open, setOpen] = useState(false);

  if (loading) return <Spinner />;
  if (!user) return error ? <div className="container py-5"><div className="alert alert-danger">{error}</div></div> : <Navigate to="/login" replace />;

  const links = [
    ['/', 'Dashboard', null, true],
    ['/estoque', 'Estoque', 'products.view'],
    ['/doacoes', 'Doações', 'donations.view'],
    ['/entregas', 'Entregas', 'deliveries.view'],
    ['/familias', 'Famílias', 'families.view'],
  ].filter((l) => !l[2] || can(l[2]));

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container">
          <span className="navbar-brand">ONG Doações</span>
          <button className="navbar-toggler" type="button" onClick={() => setOpen(!open)} aria-label="Menu">
            <span className="navbar-toggler-icon" />
          </button>
          <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
            <ul className="navbar-nav me-auto">
              {links.map(([to, label, , end]) => (
                <li className="nav-item" key={to}>
                  <NavLink to={to} end={!!end} className="nav-link" onClick={() => setOpen(false)}>{label}</NavLink>
                </li>
              ))}
            </ul>
            <div className="d-flex align-items-center gap-2">
              <span className="text-white-50 small">{user.name} ({user.role})</span>
              <a className="btn btn-outline-light btn-sm" href="/" title="Versão completa com cadastros e administração">Sistema completo</a>
              <button className="btn btn-outline-light btn-sm" onClick={logout}>Sair</button>
            </div>
          </div>
        </div>
      </nav>
      <main className="container py-4"><Outlet /></main>
    </>
  );
}

export const Spinner = () => (
  <div className="text-center py-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Carregando...</span></div></div>
);

export const ErrorAlert = ({ children }) => (children ? <div className="alert alert-danger">{children}</div> : null);

export const StatusBadge = ({ status }) => {
  const s = STATUS[status] || { label: status, cls: 'secondary' };
  return <span className={`badge bg-${s.cls}`}>{s.label}</span>;
};

export const PageHeader = ({ title, children }) => (
  <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
    <h1 className="h3 mb-0">{title}</h1><div className="d-flex gap-2">{children}</div>
  </div>
);

// Linhas de itens (produto + quantidade) usadas em doações e entregas
export function ItemsEditor({ products, items, onChange, showStock }) {
  const set = (i, patch) => onChange(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const remove = (i) => onChange(items.length > 1 ? items.filter((_, k) => k !== i) : [{ product_id: '', quantity: '' }]);
  return (
    <>
      {items.map((it, i) => {
        const p = products.find((x) => String(x.id) === String(it.product_id));
        return (
          <div className="row g-2 mb-2" key={i}>
            <div className="col-md-8">
              <select className="form-select" value={it.product_id} onChange={(e) => set(i, { product_id: e.target.value })} required>
                <option value="">Selecione o produto...</option>
                {products.map((x) => (
                  <option key={x.id} value={x.id}>{x.name} ({x.unit}{showStock ? ` · estoque: ${x.stock}` : ''})</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <input type="number" min="1" step="1" className={`form-control ${showStock && p && Number(it.quantity) > p.stock ? 'is-invalid' : ''}`}
                placeholder="Quantidade" value={it.quantity} onChange={(e) => set(i, { quantity: e.target.value })} required />
              {showStock && p && Number(it.quantity) > p.stock && <div className="invalid-feedback">Acima do estoque ({p.stock}).</div>}
            </div>
            <div className="col-md-1"><button type="button" className="btn btn-outline-danger w-100" onClick={() => remove(i)} title="Remover">&times;</button></div>
          </div>
        );
      })}
      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => onChange([...items, { product_id: '', quantity: '' }])}>+ Adicionar item</button>
    </>
  );
}
