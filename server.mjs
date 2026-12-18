import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DIST_DIR = path.join(__dirname, 'dist');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function readReports() {
  if (!fs.existsSync(REPORTS_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(REPORTS_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function writeReports(reports) {
  fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2), 'utf8');
}

const seeds = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/sample-reports.json'), 'utf8'));
const existing = readReports() || [];
const missing = seeds.filter(seed => !existing.some(report => report.id === seed.id));
if (missing.length) writeReports([...existing, ...missing]);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const calls = new Map();
let daily = {day:'', count:0};
function allowCall(req) {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0,10);
  if (daily.day !== day) { daily = {day,count:0}; calls.clear(); }
  const ip = process.env.RENDER ? String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').at(-1).trim() : req.socket.remoteAddress;
  const recent = (calls.get(ip) || []).filter(t => now-t < 3600000);
  if (recent.length >= 10 || daily.count >= Number(process.env.AI_DAILY_LIMIT || 100)) return false;
  calls.set(ip,[...recent,now]); daily.count++; return true;
}

function validated(result, context) {
  const score = v => Number.isFinite(v) && v >= 0 && v <= 100;
  if (context === 'verify') {
    return ['Appears removed','Partially removed','Still visible','New debris detected','Insufficient evidence'].includes(result.verdict)
      && score(result.confidence) && typeof result.notes === 'string' ? result : null;
  }
  if (!Array.isArray(result.detections) || !['Low','Medium','High','Critical'].includes(result.severity)
      || typeof result.ecologicalRisk !== 'string' || typeof result.recommendedAction !== 'string') return null;
  for (const box of result.detections) {
    if (!box || typeof box.label !== 'string' || !['Fishing Net','Plastic Bottles','Plastic Bags','Ropes & Lines','Metal & Solid Waste','Unidentified Debris','Natural Mangrove Root'].includes(box.category) || typeof box.isNatural !== 'boolean'
      || !score(box.confidence) || !Array.isArray(box.bbox) || box.bbox.length !== 4 || !box.bbox.every(Number.isFinite)) return null;
    const [x,y,w,h] = box.bbox.map(n => Math.max(0,Math.min(100,n)));
    box.bbox = [x,y,Math.min(100-x,w),Math.min(100-y,h)];
    if (!box.bbox[2] || !box.bbox[3]) return null;
  }
  return result;
}

async function analyzeWithVisionModel(imageBase64, context = 'single') {
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey) return null;

  for (const img of [imageBase64].flat()) {
    if (typeof img !== 'string' || img.length > 3_000_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(img)) return null;
  }
  const prompt =
    context === 'verify'
      ? 'Compare these before and after mangrove cleanup photos. Return JSON with fields: verdict (one of: "Appears removed", "Partially removed", "Still visible", "New debris detected", "Insufficient evidence"), confidence (0-100), notes (concise explanation accounting for angle/lighting/tide).'
      : 'Analyze this mangrove ecosystem photo for human-generated marine debris. Distinguish natural mangrove roots/branches from waste. Return JSON with fields: detections (array of {label, category, confidence, bbox:[x,y,w,h] in 0-100%, isNatural:boolean}), severity ("Critical"|"High"|"Medium"|"Low"), ecologicalRisk (string), recommendedAction (string).';

  const content = [{ type: 'text', text: prompt }];
  if (Array.isArray(imageBase64)) {
    for (const img of imageBase64) {
      content.push({ type: 'image_url', image_url: { url: img } });
    }
  } else {
    content.push({ type: 'image_url', image_url: { url: imageBase64 } });
  }

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: process.env.VISION_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
      max_tokens: 600,
    }),
  });

  if (!resp.ok) throw new Error(`Vision API error: ${resp.status}`);
  const payload = await resp.json();
  try { return validated(JSON.parse(payload.choices?.[0]?.message?.content || '{}'),context); } catch { return null; }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/health') {
    const hasLiveAi = Boolean(process.env.OPENAI_API_KEY);
    sendJson(res, 200, {
      ok: true,
      mode: hasLiveAi ? 'live' : 'demo',
      aiConfigured: hasLiveAi,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (url.pathname === '/api/reports' && req.method === 'GET') {
    const reports = readReports();
    sendJson(res, 200, { reports: reports ?? [] });
    return;
  }

  if (url.pathname === '/api/reports' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const reports = readReports() ?? [];
      const nextNum = reports.length + 1;
      const caseId = body.id || `QW-2026-${String(nextNum).padStart(3, '0')}`;
      const record = {
        ...body,
        id: caseId,
        createdAt: body.createdAt || new Date().toISOString(),
      };
      const prior = reports.find(r => r.id === caseId);
      if (prior) return sendJson(res, 200, { report: prior });
      reports.unshift(record);
      writeReports(reports);
      sendJson(res, 201, { report: record });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid request' });
    }
    return;
  }

  if (url.pathname.startsWith('/api/reports/') && req.method === 'PATCH') {
    try {
      const id = decodeURIComponent(url.pathname.replace('/api/reports/', ''));
      const body = await readBody(req);
      const reports = readReports() ?? [];
      const idx = reports.findIndex((r) => r.id === id);
      if (idx === -1) {
        sendJson(res, 404, { error: 'Report not found' });
        return;
      }
      if (body.updatedAt && body.updatedAt < reports[idx].updatedAt) return sendJson(res, 200, {report:reports[idx]});
      reports[idx] = { ...reports[idx], ...body, id };
      writeReports(reports);
      sendJson(res, 200, { report: reports[idx] });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Invalid update' });
    }
    return;
  }

  if (url.pathname === '/api/upload' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const dataUrl = String(body.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match || dataUrl.length > 3_000_000) {
        sendJson(res, 400, { error: 'Invalid image data URL' });
        return;
      }
      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const filename = `${crypto.randomUUID()}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS_DIR, filename), Buffer.from(match[2], 'base64'));
      sendJson(res, 201, { url: `/uploads/${filename}` });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Upload failed' });
    }
    return;
  }

  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    try {
      if (process.env.OPENAI_API_KEY && !allowCall(req)) return sendJson(res,429,{error:'AI call limit reached'});
      const body = await readBody(req, 6_100_000);
      const live = await analyzeWithVisionModel(body.imageBase64, 'single');
      if (live) {
        sendJson(res, 200, { mode: 'live', result: live });
        return;
      }
      sendJson(res, 200, { mode: 'unavailable', error: 'could not analyse', result: null });
    } catch (err) {
      sendJson(res, 502, { error: err instanceof Error ? err.message : 'Analysis failed' });
    }
    return;
  }

  if (url.pathname === '/api/verify' && req.method === 'POST') {
    try {
      if (process.env.OPENAI_API_KEY && !allowCall(req)) return sendJson(res,429,{error:'AI call limit reached'});
      const body = await readBody(req, 6_100_000);
      const live = await analyzeWithVisionModel([body.beforeImage, body.afterImage], 'verify');
      if (live) {
        sendJson(res, 200, { mode: 'live', result: live });
        return;
      }
      sendJson(res, 200, { mode: 'unavailable', error: 'could not analyse', result: null });
    } catch (err) {
      sendJson(res, 502, { error: err instanceof Error ? err.message : 'Verification failed' });
    }
    return;
  }

  if (url.pathname.startsWith('/uploads/')) {
    const safeName = path.basename(url.pathname);
    const filePath = path.join(UPLOADS_DIR, safeName);
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Access-Control-Allow-Origin':'*', 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
  }

  // Serve built static frontend from dist/
  const reqPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const candidate = path.join(DIST_DIR, reqPath);
  const resolved = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ? candidate
    : path.join(DIST_DIR, 'index.html');

  if (fs.existsSync(resolved)) {
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(resolved).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found. Run npm run build first.');
});

server.listen(PORT, () => {
  console.log(`Qurm Watch server listening on http://127.0.0.1:${PORT}`);
});
