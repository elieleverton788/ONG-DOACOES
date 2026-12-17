import { Link } from 'react-router-dom';
import { fmtDate, useFetch } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, PageHeader, Spinner } from '../components.jsx';

export default function Donations() {
  const { can } = useAuth();
  const { data, loading, error } = useFetch('/donations');
  if (loading) return <Spinner />;
  if (error) return <ErrorAlert>{error}</ErrorAlert>;
  return (
    <>
      <PageHeader title="Doações">
        {can('donations.manage') && <Link className="btn btn-primary" to="/doacoes/nova">+ Registrar doação</Link>}
      </PageHeader>
      <div className="card shadow-sm"><div className="table-responsive"><table className="table table-hover mb-0">
        <thead className="table-light"><tr><th>#</th><th>Data</th><th>Doador</th><th>Itens</th><th>Registrado por</th></tr></thead>
        <tbody>
          {!data.length && <tr><td colSpan="5" className="text-center text-muted py-4">Nenhuma doação registrada.</td></tr>}
          {data.map((d) => (
            <tr key={d.id}><td>{d.id}</td><td>{fmtDate(d.received_at)}</td><td>{d.donor ? d.donor.name : 'Anônimo'}</td>
              <td>{d.items.map((i) => `${i.quantity} ${i.product.unit} de ${i.product.name}`).join('; ')}</td>
              <td>{d.registeredBy ? d.registeredBy.name : '—'}</td></tr>
          ))}
        </tbody></table></div></div>
    </>
  );
}
