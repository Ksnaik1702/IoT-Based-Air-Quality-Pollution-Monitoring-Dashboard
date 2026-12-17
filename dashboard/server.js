/**
 * IoT-Based Air Quality & Pollution Monitoring Dashboard Server
 * Zero-dependency Node.js HTTP + SSE server with:
 *  - Multi-node telemetry simulator (AirNode1, AirNode2, AirNode3)
 *  - Real ESP32 HTTP ingestion endpoint (POST /api/ingest)
 *  - AQI calculation & alert evaluation (PM2.5 > 100 or Gas > 250)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const PM25_BREAKPOINTS = [
  [0.0, 12.0, 0, 50],
  [12.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 150.4, 151, 200],
  [150.5, 250.4, 201, 300],
  [250.5, 500.4, 301, 500],
];

function calculatePM25AQI(pm25) {
  if (pm25 < 0) return 0;
  for (const [cLo, cHi, iLo, iHi] of PM25_BREAKPOINTS) {
    if (pm25 <= cHi) {
      return Math.round(((iHi - iLo) * (pm25 - cLo)) / (cHi - cLo) + iLo);
    }
  }
  return 500;
}

function classifyAQI(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 200) return 'Unhealthy';
  return 'Hazardous';
}

const nodes = {
  AirNode1: {
    id: 'AirNode1',
    zone: 'Bhosari Industrial Estate',
    gps: '18.6298° N, 73.8477° E',
    coords: { x: 24, y: 27 },
    topic: 'airquality/node1/data',
    base: { pm25: 58, pm10: 96, gas: 185, temp: 31.0, hum: 55.0 },
    history: [],
    latest: null,
  },
  AirNode2: {
    id: 'AirNode2',
    zone: 'Shivajinagar Traffic Hub',
    gps: '18.5308° N, 73.8475° E',
    coords: { x: 52, y: 58 },
    topic: 'airquality/node2/data',
    base: { pm25: 32, pm10: 62, gas: 150, temp: 29.5, hum: 52.0 },
    history: [],
    latest: null,
  },
  AirNode3: {
    id: 'AirNode3',
    zone: 'Baner Biodiversity Park',
    gps: '18.5590° N, 73.7868° E',
    coords: { x: 79, y: 36 },
    topic: 'airquality/node3/data',
    base: { pm25: 11, pm10: 24, gas: 82, temp: 26.2, hum: 61.0 },
    history: [],
    latest: null,
  },
};

const alerts = [];
const sseClients = new Set();

function recordReading(nodeId, payload) {
  const node = nodes[nodeId] || (nodes[nodeId] = {
    id: nodeId,
    zone: payload.zone || 'Field Node',
    coords: { x: 50, y: 50 },
    topic: `airquality/${nodeId.toLowerCase()}/data`,
    base: { pm25: payload.pm25, pm10: payload.pm10, gas: payload.gas, temp: payload.temp, hum: payload.hum },
    history: [],
    latest: null,
  });

  const aqi = typeof payload.aqi === 'number' ? payload.aqi : calculatePM25AQI(payload.pm25);
  const category = classifyAQI(aqi);
  const reading = {
    node: node.id,
    zone: node.zone,
    timestamp: new Date().toISOString(),
    pm25: Number(payload.pm25.toFixed(1)),
    pm10: Number(payload.pm10.toFixed(1)),
    gas: Math.round(payload.gas),
    temp: Number(payload.temp.toFixed(1)),
    hum: Number(payload.hum.toFixed(1)),
    aqi,
    category,
  };

  node.latest = reading;
  node.history.push(reading);
  if (node.history.length > 48) node.history.shift();

  if (reading.pm25 > 100 || reading.gas > 250) {
    alerts.unshift({
      id: `${Date.now()}-${node.id}`,
      node: node.id,
      zone: node.zone,
      timestamp: reading.timestamp,
      pm25: reading.pm25,
      gas: reading.gas,
      aqi: reading.aqi,
      message: `Air Quality Alert (${node.zone}): PM2.5=${reading.pm25} ug/m3, Gas=${reading.gas}`,
      channels: ['Dashboard', 'Buzzer/LED', 'Telegram/Email'],
    });
    if (alerts.length > 25) alerts.pop();
  }
  return reading;
}

function jitter(val, spread, min = 0) {
  return Math.max(min, val + (Math.random() - 0.5) * spread);
}

// Seed 24 historical points per node for immediate 24h trend chart rendering
for (const node of Object.values(nodes)) {
  for (let i = 24; i > 0; i--) {
    recordReading(node.id, {
      pm25: jitter(node.base.pm25, 14, 4),
      pm10: jitter(node.base.pm10, 22, 8),
      gas: jitter(node.base.gas, 35, 40),
      temp: jitter(node.base.temp, 2.2, 15),
      hum: jitter(node.base.hum, 6.0, 20),
    });
  }
}

function broadcastState() {
  const snapshot = JSON.stringify({
    nodes: Object.values(nodes).map((n) => ({
      id: n.id,
      zone: n.zone,
      gps: n.gps,
      coords: n.coords,
      topic: n.topic,
      latest: n.latest,
      history: n.history,
    })),
    alerts,
  });

  for (const res of sseClients) {
    res.write(`data: ${snapshot}\n\n`);
  }
}

// Periodic telemetry simulation every 3 seconds
setInterval(() => {
  for (const node of Object.values(nodes)) {
    recordReading(node.id, {
      pm25: jitter(node.base.pm25, 16, 4),
      pm10: jitter(node.base.pm10, 24, 8),
      gas: jitter(node.base.gas, 40, 40),
      temp: jitter(node.base.temp, 1.4, 15),
      hum: jitter(node.base.hum, 4.0, 20),
    });
  }
  broadcastState();
}, 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && reqUrl.pathname === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    broadcastState();
    return;
  }

  if (req.method === 'GET' && reqUrl.pathname === '/api/telemetry') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      nodes: Object.values(nodes).map((n) => ({
        id: n.id,
        zone: n.zone,
        gps: n.gps,
        coords: n.coords,
        topic: n.topic,
        latest: n.latest,
        history: n.history,
      })),
      alerts,
    }));
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/ingest') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const nodeId = data.node || 'AirNode1';
        const reading = recordReading(nodeId, {
          pm25: Number(data.pm25 ?? 0),
          pm10: Number(data.pm10 ?? 0),
          gas: Number(data.gas ?? 0),
          temp: Number(data.temp ?? 25),
          hum: Number(data.hum ?? 50),
          zone: data.zone,
        });
        broadcastState();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', reading }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
      }
    });
    return;
  }

  if (req.method === 'POST' && reqUrl.pathname === '/api/simulate-spike') {
    const nodeId = reqUrl.searchParams.get('node') || 'AirNode1';
    const reading = recordReading(nodeId, {
      pm25: 142.5,
      pm10: 215.0,
      gas: 288,
      temp: 33.4,
      hum: 48.0,
    });
    broadcastState();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'spike_injected', reading }));
    return;
  }

  const safePath = reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname;
  const filePath = path.join(PUBLIC_DIR, path.normalize(safePath).replace(/^(\.\.[/\\])+/, ''));
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Air Quality Dashboard running at http://localhost:${PORT}`);
});
