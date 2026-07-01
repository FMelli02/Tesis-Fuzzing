import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const getScans    = ()        => api.get('/scans').then(r => r.data);
export const getScan     = (id)      => api.get(`/scans/${id}`).then(r => r.data);
export const startScan   = (url)     => api.post('/scan/start', { targetUrl: url }).then(r => r.data);
export const checkHealth = ()        => api.get('/health').then(r => r.data);
