import { useNavigate } from 'react-router-dom';

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function SevBar({ high, medium, low, total }) {
  if (!total) return <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>;
  return (
    <div className="sev-bar" title={`High: ${high} · Medium: ${medium} · Low: ${low}`}>
      {high   > 0 && <div style={{ flex: high,   background: 'var(--high)' }} />}
      {medium > 0 && <div style={{ flex: medium, background: 'var(--medium)' }} />}
      {low    > 0 && <div style={{ flex: low,    background: 'var(--low)' }} />}
    </div>
  );
}

export default function ScanList({ scans, loading }) {
  const navigate = useNavigate();

  if (loading) return (
    <div className="page-load"><div className="spinner" /> Cargando escaneos...</div>
  );

  if (!scans?.length) return (
    <div className="table-shell">
      <div className="empty-state">
        <div className="empty-icon">🛡️</div>
        <div className="empty-title">Sin escaneos registrados</div>
        <div className="empty-sub">Iniciá una exploración arriba para comenzar.</div>
      </div>
    </div>
  );

  return (
    <div className="table-shell">
      <table className="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Target</th>
            <th>Fecha</th>
            <th style={{ textAlign: 'right' }}>Total</th>
            <th style={{ textAlign: 'right' }}>High</th>
            <th style={{ textAlign: 'right' }}>Medium</th>
            <th style={{ textAlign: 'right' }}>Low</th>
            <th>Distribución</th>
          </tr>
        </thead>
        <tbody>
          {scans.map(s => (
            <tr key={s.id} className="clickable" onClick={() => navigate(`/scan/${s.id}`)}>
              <td><span className="cell-id">{s.id}</span></td>
              <td><span className="cell-mono">{s.target_url}</span></td>
              <td><span className="cell-muted">{fmt(s.scan_date)}</span></td>
              <td style={{ textAlign: 'right' }}><span className="num num-accent">{s.total_vulnerabilities ?? 0}</span></td>
              <td style={{ textAlign: 'right' }}><span className="num num-high">{s.high_count ?? 0}</span></td>
              <td style={{ textAlign: 'right' }}><span className="num num-medium">{s.medium_count ?? 0}</span></td>
              <td style={{ textAlign: 'right' }}><span className="num num-low">{s.low_count ?? 0}</span></td>
              <td>
                <SevBar
                  high={s.high_count ?? 0}
                  medium={s.medium_count ?? 0}
                  low={s.low_count ?? 0}
                  total={s.total_vulnerabilities ?? 0}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
