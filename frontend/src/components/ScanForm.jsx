import { useState } from 'react';
import { startScan } from '../api/client.js';

export default function ScanForm({ onScanStarted, scanRunning }) {
  const [url, setUrl]         = useState('http://dvwa');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await startScan(url.trim());
      setSuccess('Escaneo iniciado. El proceso tarda entre 25 y 40 minutos.');
      onScanStarted?.(url.trim());
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  const busy = loading || scanRunning;

  return (
    <div className="scan-form-card mb-6">
      <div className="scan-form-title">Nueva exploración</div>
      <div className="scan-form-sub">
        Ingresá la URL del target para iniciar el pipeline ZAP → ffuf → SQLMap
      </div>

      <form onSubmit={handleSubmit}>
        <div className="scan-input-row">
          <input
            className="scan-input"
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="http://dvwa"
            disabled={busy}
            spellCheck={false}
          />
          <button className="btn btn-primary" type="submit" disabled={busy || !url.trim()}>
            {loading ? (
              <><div className="spinner" style={{ borderTopColor: '#fff' }} /> Iniciando</>
            ) : scanRunning ? (
              <><div className="spinner" style={{ borderTopColor: '#fff' }} /> En progreso</>
            ) : (
              '▶ Iniciar escaneo'
            )}
          </button>
        </div>

        {error   && <div className="msg msg-error">⚠ {error}</div>}
        {success && <div className="msg msg-success">✓ {success}</div>}
      </form>
    </div>
  );
}
