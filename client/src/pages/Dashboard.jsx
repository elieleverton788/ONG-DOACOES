import { Link } from 'react-router-dom';
import { fmtDate, useFetch, STATUS } from '../api.js';
import { useAuth } from '../auth.jsx';
import { ErrorAlert, PageHeader, Spinner, StatusBadge } from '../components.jsx';

export default function Dashboard() {
  const { user, can } = useAuth();
  const { data, loading, error, reload } = useFetch('/dashboard');
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorAlert>{error}</ErrorAlert>;
  const { stats: s, lowStock, recentDonations, recentDeliveries } = data;

  const cards = [
    ['Doações recebidas', s.totalDonations, `${s.donations30} nos últimos 30 dias`, 'primary'],
    ['Unidades doadas', s.unitsReceived, 'total acumulado', 'info'],
    ['Itens em estoque', s.stockUnits, `${s.productsCount} produtos cadastrados`, 'success'],
    ['Famílias atendidas', s.familiesServed, `${s.activeFamilies} famílias ativas`, 'warning'],
  ];
  const totalDeliveries = Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1;

  return (
    <>
      <PageHeader title={`Olá, ${user.name}`}><button className="btn btn-outline-secondary btn-sm" onClick={reload}>Atualizar</button></PageHeader>
      <div className="row g-3 mb-4">
        {cards.map(([label, value, sub, color]) => (
          <div className="col-sm-6 col-lg-3" key={label}>
            <div className={`card shadow-sm h-100 border-top border-3 border-${color}`}><div className="card-body">
              <div className="text-muted small">{label}</div><div className="display-6 fw-semibold">{value}</div><div className="text-muted small">{sub}</div>
            </div></div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-lg-4"><div className="card shadow-sm h-100"><div className="card-header">Entregas por status</div>
          <div className="card-body">
            {Object.entries(STATUS).map(([k, v]) => (
              <div className="mb-3" key={k}>
                <div className="d-flex justify-content-between mb-1"><span className={`badge bg-${v.cls}`}>{v.label}</span><strong>{s.byStatus[k]}</strong></div>
                <div className="progress" style={{ height: 6 }}>
                  <div className={`progress-bar bg-${v.cls.split(' ')[0]}`} style={{ width: `${(s.byStatus[k] / totalDeliveries) * 100}%` }} />
                </div>
              </div>
            ))}
          </div></div></div>

        <div className="col-lg-8"><div className="card shadow-sm h-100"><div className="card-header">Estoque baixo</div>
          {!lowStock.length ? <div className="card-body text-muted">Nenhum produto abaixo do estoque mínimo.</div> : (
            <table className="table table-sm mb-0"><thead><tr><th>Produto</th><th className="text-end">Atual</th><th className="text-end">Mínimo</th></tr></thead>
              <tbody>{lowStock.map((p) => (
                <tr key={p.id}><td>{p.name}</td><td className="text-end text-danger fw-semibold">{p.stock} {p.unit}</td><td className="text-end">{p.min_stock}</td></tr>
              ))}</tbody></table>
          )}</div></div>

        {can('donations.view') && (
          <div className="col-lg-6"><div className="card shadow-sm h-100">
            <div className="card-header d-flex justify-content-between">Últimas doações <Link to="/doacoes">ver todas</Link></div>
            <ul className="list-group list-group-flush">
              {!recentDonations.length && <li className="list-group-item text-muted">Sem registros.</li>}
              {recentDonations.map((d) => (
                <li className="list-group-item d-flex justify-content-between" key={d.id}>
                  <span>#{d.id} · {d.donor ? d.donor.name : 'Anônimo'}</span><span className="text-muted">{fmtDate(d.received_at)}</span>
                </li>))}
            </ul></div></div>
        )}
        {can('deliveries.view') && (
          <div className="col-lg-6"><div className="card shadow-sm h-100">
            <div className="card-header d-flex justify-content-between">Últimas entregas <Link to="/entregas">ver todas</Link></div>
            <ul className="list-group list-group-flush">
              {!recentDeliveries.length && <li className="list-group-item text-muted">Sem registros.</li>}
              {recentDeliveries.map((d) => (
                <li className="list-group-item d-flex justify-content-between" key={d.id}>
                  <span>#{d.id} · {d.family.responsible_name}</span><StatusBadge status={d.status} />
                </li>))}
            </ul></div></div>
        )}
      </div>
    </>
  );
}
