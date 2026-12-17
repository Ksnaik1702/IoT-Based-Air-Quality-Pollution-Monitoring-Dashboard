const nodeSelector = document.getElementById('nodeSelector');
const spikeBtn = document.getElementById('spikeBtn');
const alertBanner = document.getElementById('alertBanner');
const alertBannerText = document.getElementById('alertBannerText');
const alertLog = document.getElementById('alertLog');
const cityMap = document.getElementById('cityMap');
const selectedNodeGps = document.getElementById('selectedNodeGps');
const trendCanvas = document.getElementById('trendCanvas');
const ctx = trendCanvas.getContext('2d');

let activeNodeId = 'AirNode1';
let latestSnapshot = null;

function aqiColor(aqi) {
  if (aqi <= 50) return '#16a34a';
  if (aqi <= 100) return '#d97706';
  if (aqi <= 200) return '#dc2626';
  return '#7e22ce';
}

function drawTrendChart(history) {
  const w = trendCanvas.width;
  const h = trendCanvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!history || history.length < 2) return;

  const pad = 28;
  const maxVal = Math.max(
    120,
    ...history.map((d) => Math.max(d.pm25, d.pm10, d.gas))
  );

  // Grid lines
  ctx.strokeStyle = 'rgba(20, 38, 31, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad + ((h - pad * 2) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(w - pad, y);
    ctx.stroke();

    const label = Math.round(maxVal * (1 - i / 4));
    ctx.fillStyle = '#5c7066';
    ctx.font = '11px sans-serif';
    ctx.fillText(String(label), 2, y + 4);
  }

  function plotSeries(key, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = pad + ((w - pad * 2) * idx) / (history.length - 1);
      const y = h - pad - ((h - pad * 2) * pt[key]) / maxVal;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  plotSeries('pm25', '#0284c7');
  plotSeries('pm10', '#d97706');
  plotSeries('gas', '#7e22ce');
}

function render(snapshot) {
  latestSnapshot = snapshot;
  const { nodes, alerts } = snapshot;

  // Populate node dropdown if needed
  if (nodeSelector.options.length !== nodes.length) {
    nodeSelector.innerHTML = '';
    nodes.forEach((n) => {
      const opt = document.createElement('option');
      opt.value = n.id;
      opt.textContent = `${n.id} — ${n.zone}`;
      nodeSelector.appendChild(opt);
    });
    nodeSelector.value = activeNodeId;
  }

  const current = nodes.find((n) => n.id === activeNodeId) || nodes[0];
  if (!current || !current.latest) return;

  const r = current.latest;
  const color = aqiColor(r.aqi);

  document.getElementById('aqiValue').textContent = r.aqi;
  document.getElementById('aqiValue').style.color = color;

  const aqiCat = document.getElementById('aqiCategory');
  aqiCat.textContent = r.category;
  aqiCat.style.background = `${color}1a`;
  aqiCat.style.color = color;

  document.getElementById('nodeMeta').textContent = `Topic: ${current.topic} | ${current.zone}`;
  selectedNodeGps.textContent = `Active Station: ${current.id} (${current.zone}) • GPS: ${current.gps || 'N/A'}`;

  document.getElementById('valPm25').textContent = r.pm25;
  document.getElementById('valPm10').textContent = r.pm10;
  document.getElementById('valGas').textContent = r.gas;
  document.getElementById('valTemp').textContent = r.temp;
  document.getElementById('valHum').textContent = r.hum;

  document.getElementById('gaugePm25').style.borderColor = r.pm25 > 100 ? '#dc2626' : '#0284c7';
  document.getElementById('gaugePm10').style.borderColor = '#d97706';
  document.getElementById('gaugeGas').style.borderColor = r.gas > 250 ? '#dc2626' : '#7e22ce';

  if (r.pm25 > 100 || r.gas > 250) {
    alertBanner.classList.remove('hidden');
    alertBannerText.textContent = `⚠️ Air Quality Alert on ${r.node} (${r.zone}): PM2.5=${r.pm25} µg/m³, Gas=${r.gas} (AQI ${r.aqi})`;
  } else {
    alertBanner.classList.add('hidden');
  }

  drawTrendChart(current.history);

  // Render Realistic City Node Pins & AQI Coverage Halos
  cityMap.querySelectorAll('.map-pin, .map-halo').forEach((el) => el.remove());
  nodes.forEach((n) => {
    const pinColor = n.latest ? aqiColor(n.latest.aqi) : '#64748b';

    const halo = document.createElement('div');
    halo.className = 'map-halo';
    halo.style.left = `${n.coords.x}%`;
    halo.style.top = `${n.coords.y}%`;
    halo.style.background = pinColor;
    cityMap.appendChild(halo);

    const pin = document.createElement('button');
    pin.className = `map-pin ${n.id === activeNodeId ? 'active' : ''}`;
    pin.style.left = `${n.coords.x}%`;
    pin.style.top = `${n.coords.y}%`;
    pin.style.borderColor = pinColor;
    pin.innerHTML = `<strong>${n.id}</strong> &bull; AQI ${n.latest ? n.latest.aqi : '--'}<br/><span class="muted">${n.zone}</span>`;
    pin.onclick = () => {
      activeNodeId = n.id;
      nodeSelector.value = n.id;
      render(latestSnapshot);
    };
    cityMap.appendChild(pin);
  });

  // Render Alert Log
  if (alerts.length === 0) {
    alertLog.innerHTML = '<li class="muted">No active alerts. Air quality within safe limits.</li>';
  } else {
    alertLog.innerHTML = alerts
      .slice(0, 10)
      .map(
        (a) =>
          `<li><strong>${new Date(a.timestamp).toLocaleTimeString()}</strong> &mdash; ${a.message} <span class="muted">[${a.channels.join(', ')}]</span></li>`
      )
      .join('');
  }
}

nodeSelector.addEventListener('change', (e) => {
  activeNodeId = e.target.value;
  if (latestSnapshot) render(latestSnapshot);
});

spikeBtn.addEventListener('click', async () => {
  await fetch(`/api/simulate-spike?node=${encodeURIComponent(activeNodeId)}`, {
    method: 'POST',
  });
});

const evtSource = new EventSource('/api/stream');
evtSource.onmessage = (event) => {
  const snapshot = JSON.parse(event.data);
  render(snapshot);
};
