import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getScan } from '../api/client.js';
import VulnerabilityChart from '../components/VulnerabilityChart.jsx';
import VulnerabilityTable from '../components/VulnerabilityTable.jsx';

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export default function ScanDetail() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [scan, setScan]   = useState(null);
  const [loading, setLoad] = useState(true);
  const [error, setError]  = useState('');

  useEffect(() => {
    getScan(id)
      .then(setScan)
      .catch(e => setError(e.response?.data?.error || e.message))
      .finally(() => setLoad(false));
  }, [id]);

  if (loading) return (
    <div className="page">
      <div className="page-load"><div className="spinner" /> Cargando resultados...</div>
    </div>
  );

  if (error) return (
    <div className="page">
      <button className="back-btn" onClick={() => navigate('/')}>← Volver</button>
      <div className="msg msg-error">⚠ {error}</div>
    </div>
  );

  const vulns = scan.vulnerabilities || [];

  return (
    <div className="page">
      <button className="back-btn" onClick={() => navigate('/')}>← Volver al listado</button>

      <div className="detail-header mb-6">
        <div className="detail-target">{scan.target_url}</div>
        <div className="detail-meta">
          <span>Escaneo <span className="mono" style={{ fontSize: 12 }}>#{scan.id}</span></span>
          <span className="meta-sep">·</span>
          <span>{fmt(scan.scan_date)}</span>
        </div>
      </div>

      <div className="stat-grid mb-6">
        <div className="stat-card total">
          <div className="stat-value">{scan.total_vulnerabilities ?? 0}</div>
          <div className="stat-label">Total</div>
        </div>
        <div className="stat-card critical">
          <div className="stat-value">{scan.critical_count ?? 0}</div>
          <div className="stat-label">Critical</div>
        </div>
        <div className="stat-card high">
          <div className="stat-value">{scan.high_count ?? 0}</div>
          <div className="stat-label">High</div>
        </div>
        <div className="stat-card medium">
          <div className="stat-value">{scan.medium_count ?? 0}</div>
          <div className="stat-label">Medium</div>
        </div>
        <div className="stat-card low">
          <div className="stat-value">{scan.low_count ?? 0}</div>
          <div className="stat-label">Low</div>
        </div>
      </div>

      <VulnerabilityChart vulnerabilities={vulns} />

      <div className="section-header mb-4">
        <span className="section-title">Vulnerabilidades detectadas</span>
        <span className="section-count">{vulns.length}</span>
      </div>

      {vulns.length === 0 ? (
        <div className="table-shell">
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">Sin vulnerabilidades individuales</div>
            <div className="empty-sub">Verificá que el nodo "Insertar Vulnerabilidades" esté activo en n8n.</div>
          </div>
        </div>
      ) : (
        <VulnerabilityTable vulnerabilities={vulns} />
      )}
    </div>
  );
}
