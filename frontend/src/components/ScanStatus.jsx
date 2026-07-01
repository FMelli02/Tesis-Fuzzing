import { useState, useEffect } from 'react';

const STAGES = ['Spider', 'FFUF', 'Active Scan', 'SQLMap', 'Guardando'];

export default function ScanStatus({ startTime, targetUrl, onCompleted }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(t);
  }, [startTime]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const pct  = Math.min(Math.round((elapsed / (30 * 60)) * 100), 95);

  // Etapa estimada según tiempo transcurrido
  const stageIdx = Math.min(Math.floor(pct / 20), STAGES.length - 1);

  return (
    <div className="scan-progress-card">
      <div className="scan-progress-icon">
        <div className="spinner" style={{ width: 18, height: 18 }} />
      </div>

      <div className="scan-progress-body">
        <div className="scan-progress-title">
          Escaneo activo — <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{STAGES[stageIdx]}</span>
        </div>
        <div className="scan-progress-target">{targetUrl}</div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="progress-info">
          {mins}m {String(secs).padStart(2, '0')}s · ~{pct}% · Los resultados aparecen al finalizar
        </div>
      </div>

      <button className="btn btn-ghost btn-sm" onClick={onCompleted}>
        Marcar como finalizado
      </button>
    </div>
  );
}
