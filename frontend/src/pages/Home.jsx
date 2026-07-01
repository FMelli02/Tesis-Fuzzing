import { useState, useEffect, useRef } from 'react';
import ScanForm   from '../components/ScanForm.jsx';
import ScanStatus from '../components/ScanStatus.jsx';
import ScanList   from '../components/ScanList.jsx';
import { getScans } from '../api/client.js';

export default function Home() {
  const [scans, setScans]           = useState([]);
  const [loadingScans, setLoading]  = useState(true);
  const [scanRunning, setScanRunning] = useState(false);
  const [scanTarget, setScanTarget]   = useState('');
  const [scanStartTime, setStartTime] = useState(null);
  const prevCount = useRef(0);
  const pollRef   = useRef(null);

  async function fetchScans() {
    try {
      const data = await getScans();
      setScans(data);
      if (scanRunning && data.length > prevCount.current) stopScan(data);
      prevCount.current = data.length;
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  function stopScan() {
    setScanRunning(false);
    clearInterval(pollRef.current);
    pollRef.current = null;
    fetchScans();
  }

  useEffect(() => {
    fetchScans();
    return () => clearInterval(pollRef.current);
  }, []);

  function handleScanStarted(url) {
    prevCount.current = scans.length;
    setScanRunning(true);
    setScanTarget(url);
    setStartTime(Date.now());
    pollRef.current = setInterval(fetchScans, 15000);
  }

  return (
    <div className="page">
      <ScanForm onScanStarted={handleScanStarted} scanRunning={scanRunning} />

      {scanRunning && (
        <ScanStatus startTime={scanStartTime} targetUrl={scanTarget} onCompleted={stopScan} />
      )}

      <div className="section-header">
        <span className="section-title">Escaneos anteriores</span>
        <span className="section-count">{scans.length}</span>
      </div>

      <ScanList scans={scans} loading={loadingScans} />
    </div>
  );
}
