import { useMemo, useState } from 'react';
import { useFetch } from '../api.js';
import { ErrorAlert, PageHeader, Spinner } from '../components.jsx';

export default function Families() {
  const { data, loading, error } = useFetch('/families');
  const [q, setQ] = useState('');
  const rows = useMemo(() => (data || []).filter((f) =>
    `${f.responsible_name} ${f.neighborhood || ''} ${f.document || ''}`.toLowerCase().includes(q.toLowerCase())), [data, q]);

  if (loading) return <Spinner />;
  if (error) return <ErrorAlert>{error}</ErrorAlert>;
  return (
    <>
      <PageHeader title="Famílias" />
      <div className="row mb-3"><div className="col-sm-8 col-md-5"><input className="form-control" placeholder="Buscar por nome, bairro ou CPF..." value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover mb-0">
        <thead className="table-light"><tr><th>Responsável</th><th>Telefone</th><th>Bairro</th><th className="text-end">Membros</th><th>Situação</th></tr></thead>
        <tbody>
          {!rows.length && <tr><td colSpan="5" className="text-center text-muted py-4">Nenhuma família encontrada.</td></tr>}
          {rows.map((f) => (
            <tr key={f.id}><td>{f.responsible_name}</td><td>{f.phone || '—'}</td><td>{f.neighborhood || '—'}</td>
              <td className="text-end">{f.members_count ?? '—'}</td>
              <td><span className={`badge bg-${f.active ? 'success' : 'secondary'}`}>{f.active ? 'Ativa' : 'Inativa'}</span></td></tr>
          ))}
        </tbody></table></div></div>
      <p className="text-muted small mt-2">Cadastro e edição de famílias estão disponíveis no sistema completo.</p>
    </>
  );
}
