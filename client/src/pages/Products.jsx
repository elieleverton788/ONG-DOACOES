import { useMemo, useState } from 'react';
import { useFetch } from '../api.js';
import { ErrorAlert, PageHeader, Spinner } from '../components.jsx';

export default function Products() {
  const { data, loading, error } = useFetch('/products');
  const [q, setQ] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);

  const rows = useMemo(() => (data || []).filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase()) && (!onlyLow || p.stock <= p.min_stock)), [data, q, onlyLow]);

  if (loading) return <Spinner />;
  if (error) return <ErrorAlert>{error}</ErrorAlert>;

  return (
    <>
      <PageHeader title="Estoque" />
      <div className="row g-2 mb-3 align-items-center">
        <div className="col-sm-8 col-md-5"><input className="form-control" placeholder="Buscar produto..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="col-auto"><div className="form-check">
          <input className="form-check-input" type="checkbox" id="low" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
          <label className="form-check-label" htmlFor="low">Somente estoque baixo</label></div></div>
      </div>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover mb-0">
        <thead className="table-light"><tr><th>Produto</th><th>Categoria</th><th className="text-end">Estoque</th><th className="text-end">Mínimo</th><th>Situação</th></tr></thead>
        <tbody>
          {!rows.length && <tr><td colSpan="5" className="text-center text-muted py-4">Nenhum produto encontrado.</td></tr>}
          {rows.map((p) => {
            const low = p.stock <= p.min_stock;
            return (
              <tr key={p.id}>
                <td>{p.name}</td><td>{p.category ? p.category.name : '—'}</td>
                <td className="text-end">{p.stock} {p.unit}</td><td className="text-end">{p.min_stock}</td>
                <td>{p.stock === 0 ? <span className="badge bg-danger">Sem estoque</span> : low ? <span className="badge bg-warning text-dark">Estoque baixo</span> : <span className="badge bg-success">OK</span>}</td>
              </tr>);
          })}
        </tbody></table></div></div>
    </>
  );
}
