const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

const pool = new Pool({
  host:     process.env.DB_HOST     || 'postgres',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'n8n',
  user:     process.env.DB_USER     || 'n8n',
  password: process.env.DB_PASS     || 'n8npassword',
});

const N8N_WEBHOOK = process.env.N8N_WEBHOOK_URL || 'http://n8n:5678/webhook/start-scan';

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: err.message });
  }
});

// ── Listar escaneos ───────────────────────────────────────────────────────────
app.get('/api/scans', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, target_url, scan_date,
              total_vulnerabilities, critical_count,
              high_count, medium_count, low_count
       FROM scans
       ORDER BY scan_date DESC
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Detalle de un escaneo ─────────────────────────────────────────────────────
app.get('/api/scans/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

  try {
    const scan = await pool.query('SELECT * FROM scans WHERE id = $1', [id]);
    if (scan.rows.length === 0) return res.status(404).json({ error: 'Escaneo no encontrado' });

    const vulns = await pool.query(
      `SELECT id, source, type, severity, url, description, solution, cweid, evidence
       FROM vulnerabilities
       WHERE scan_id = $1
       ORDER BY
         CASE severity
           WHEN 'Critical' THEN 1
           WHEN 'High'     THEN 2
           WHEN 'Medium'   THEN 3
           WHEN 'Low'      THEN 4
           ELSE 5
         END,
         source`,
      [id]
    );

    res.json({ ...scan.rows[0], vulnerabilities: vulns.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Iniciar escaneo ───────────────────────────────────────────────────────────
app.post('/api/scan/start', async (req, res) => {
  const { targetUrl } = req.body;
  if (!targetUrl) return res.status(400).json({ error: 'targetUrl es requerido' });

  try {
    const response = await fetch(N8N_WEBHOOK, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ targetUrl }),
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(502).json({ error: `n8n respondió ${response.status}: ${text}` });
    }

    res.json({ success: true, message: 'Escaneo iniciado correctamente' });
  } catch (err) {
    res.status(500).json({ error: `No se pudo conectar con n8n: ${err.message}` });
  }
});

// ── Catch-all: servir React ───────────────────────────────────────────────────
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[FuzzDash] Servidor corriendo en http://localhost:${PORT}`);
  console.log(`[FuzzDash] PostgreSQL: ${process.env.DB_HOST || 'postgres'}`);
  console.log(`[FuzzDash] n8n Webhook: ${N8N_WEBHOOK}`);
});
