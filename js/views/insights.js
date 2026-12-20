// Insights & Charts View: Crisp dependency-free SVG charts & real calculated correlations

import { icons } from '../icons.js';
import {
  SCHEDULE_KINDS,
  getAnalytics,
  getScheduleKindLabel,
  seedHistoryMetricsIfEmpty,
} from '../store.js';
import { escapeHtml, getDayShortInfo } from '../utils.js';

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderTrendChartSvg(series) {
  const W = 680;
  const H = 220;
  const padL = 32;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = (i) => padL + (series.length > 1 ? (i / (series.length - 1)) * innerW : innerW / 2);
  const yForRating = (val) => padT + innerH - ((val - 1) / 4) * innerH;
  const yForSleep = (hrs) => {
    const clamped = Math.max(4, Math.min(10, hrs));
    return padT + innerH - ((clamped - 4) / 6) * innerH;
  };

  const energyPts = series
    .map((s, i) => (s.energy > 0 ? { x: xFor(i), y: yForRating(s.energy), val: s.energy, key: s.key } : null))
    .filter(Boolean);
  const moodPts = series
    .map((s, i) => (s.mood > 0 ? { x: xFor(i), y: yForRating(s.mood), val: s.mood, key: s.key } : null))
    .filter(Boolean);
  const sleepPts = series
    .map((s, i) => (s.sleepHours > 0 ? { x: xFor(i), y: yForSleep(s.sleepHours), val: s.sleepHours, key: s.key } : null))
    .filter(Boolean);

  const gridLines = [1, 2, 3, 4, 5].map((tick) => {
    const y = yForRating(tick);
    return `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${tick === 1 ? 'none' : '3 4'}" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="11">${tick}</text>
    `;
  }).join('');

  const xLabels = series.map((s, i) => {
    const show = i === 0 || i === series.length - 1 || i % 2 === 1;
    if (!show) return '';
    const info = getDayShortInfo(s.key);
    return `<text x="${xFor(i)}" y="${H - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5">${info.day} ${info.weekday}</text>`;
  }).join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Динамика энергии, настроения и сна за 14 дней">
      ${gridLines}
      ${xLabels}

      ${sleepPts.length >= 2 ? `
        <path d="${buildSmoothPath(sleepPts)}" fill="none" stroke="var(--cat-study)" stroke-width="2" stroke-dasharray="4 4" opacity="0.85" />
      ` : ''}
      ${moodPts.length >= 2 ? `
        <path d="${buildSmoothPath(moodPts)}" fill="none" stroke="var(--amber)" stroke-width="2.4" stroke-linecap="round" />
      ` : ''}
      ${energyPts.length >= 2 ? `
        <path d="${buildSmoothPath(energyPts)}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" />
      ` : ''}

      ${energyPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"><title>${p.key}: энергия ${p.val}/5</title></circle>`).join('')}
      ${moodPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="var(--surface)" stroke="var(--amber)" stroke-width="2"><title>${p.key}: настроение ${p.val}/5</title></circle>`).join('')}
      ${sleepPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="2.8" fill="var(--cat-study)"><title>${p.key}: сон ${p.val} ч</title></circle>`).join('')}
    </svg>
  `;
}

function renderHabitBarChartSvg(series) {
  const W = 680;
  const H = 170;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const step = innerW / series.length;
  const barW = Math.min(26, step * 0.62);

  return `
    <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Выполнение привычек по дням">
      ${[0, 50, 100].map((pct) => {
        const y = padT + innerH - (pct / 100) * innerH;
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${pct === 0 ? 'none' : '3 4'}" />
          <text x="${padL - 7}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5">${pct}%</text>
        `;
      }).join('')}

      ${series.map((s, i) => {
        const cx = padL + i * step + step / 2;
        const h = Math.max(2, (s.habitPct / 100) * innerH);
        const y = padT + innerH - h;
        const info = getDayShortInfo(s.key);
        const fill = s.habitPct >= 80 ? 'var(--accent)' : s.habitPct >= 40 ? 'var(--accent-soft)' : 'var(--surface-muted)';
        const stroke = s.habitPct >= 40 && s.habitPct < 80 ? 'var(--accent)' : 'none';
        return `
          <g>
            <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1">
              <title>${s.key}: ${s.habitPct}% привычек</title>
            </rect>
            ${i % 2 === 1 || i === series.length - 1 ? `<text x="${cx}" y="${H - 9}" text-anchor="middle" fill="var(--text-muted)" font-size="10">${info.day}</text>` : ''}
          </g>
        `;
      }).join('')}
    </svg>
  `;
}

export function renderInsights(container, ctx) {
  const data = getAnalytics(14);
  const { scheduleBreakdown } = data;
  const maxKindHours = Math.max(1, ...Object.values(scheduleBreakdown.totals));

  container.innerHTML = `
    <div class="view-enter">
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Последние 14 дней</div>
          <h1 class="page-title">Графики и инсайты</h1>
          <p class="page-subtitle">Видишь связь между сном, привычками, настроением и учебной нагрузкой.</p>
        </div>
        ${!data.hasMetrics ? `
          <button type="button" class="btn btn-secondary btn-sm" id="seed-metrics-btn">
            ${icons.sparkles(14)} Заполнить демо-историю
          </button>
        ` : ''}
      </header>

      <div class="kpi-grid-4">
        <div class="stat-card">
          <div class="stat-label">Средняя энергия</div>
          <div class="stat-value">${data.avgEnergy ? data.avgEnergy.toFixed(1) : '—'}<span class="stat-unit">/5</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Средний сон</div>
          <div class="stat-value">${data.avgSleep ? data.avgSleep.toFixed(1) : '—'}<span class="stat-unit"> ч</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Привычки (14 д)</div>
          <div class="stat-value">${data.avgHabitPct}<span class="stat-unit">%</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Оценка дня</div>
          <div class="stat-value">${data.avgScore ? data.avgScore.toFixed(1) : '—'}<span class="stat-unit">/5</span></div>
        </div>
      </div>

      <!-- Insights -->
      <section class="insights-cards">
        ${data.insights.length === 0 ? `
          <div class="card empty-state">
            <strong>Пока мало данных для корреляций</strong>
            Отмечай сон и энергию утром несколько дней подряд — и здесь появятся живые наблюдения.
          </div>
        ` : data.insights.map((ins) => `
          <div class="insight-card tone-${escapeHtml(ins.tone)}">
            <div class="insight-head">
              ${icons.lightbulb(15)}
              <strong>${escapeHtml(ins.title)}</strong>
            </div>
            <p>${escapeHtml(ins.body)}</p>
          </div>
        `).join('')}
      </section>

      <!-- Multi-line chart -->
      <section class="card" style="margin-bottom: 18px;">
        <div class="card-header" style="flex-wrap:wrap; gap:10px;">
          <h2 class="card-title">${icons.trendingUp(16)} Энергия, настроение и сон</h2>
          <div class="chart-legend">
            <span><i class="legend-line" style="background:var(--accent)"></i> Энергия</span>
            <span><i class="legend-line" style="background:var(--amber)"></i> Настроение</span>
            <span><i class="legend-line dashed" style="border-color:var(--cat-study)"></i> Сон (4–10 ч)</span>
          </div>
        </div>
        ${data.hasMetrics
          ? renderTrendChartSvg(data.series)
          : `<div class="empty-state">Заполняй утреннюю настройку дня — график оживёт автоматически.</div>`}
      </section>

      <div class="today-grid">
        <!-- Habit bar chart -->
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icons.barChart(16)} Привычки по дням</h2>
            <span class="card-meta">14 дней</span>
          </div>
          ${renderHabitBarChartSvg(data.series)}
        </section>

        <!-- Weekly schedule breakdown -->
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">${icons.calendar(16)} Баланс недели</h2>
            <span class="card-meta">${scheduleBreakdown.totalHours.toFixed(1).replace('.0', '')} ч всего</span>
          </div>
          ${scheduleBreakdown.totalHours === 0 ? `
            <div class="empty-state" style="padding:18px 8px;">
              Добавь пары или события во вкладке «Календарь».
            </div>
          ` : `
            <div class="breakdown-list">
              ${SCHEDULE_KINDS.filter((k) => scheduleBreakdown.totals[k.id] > 0).map((k) => {
                const hrs = scheduleBreakdown.totals[k.id];
                const pct = Math.round((hrs / maxKindHours) * 100);
                return `
                  <div class="breakdown-row">
                    <div class="breakdown-top">
                      <span>${escapeHtml(getScheduleKindLabel(k.id))}</span>
                      <strong>${hrs.toFixed(1).replace('.0', '')} ч</strong>
                    </div>
                    <div class="progress-bar sm">
                      <div class="progress-fill bar-kind-${k.id}" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </section>
      </div>
    </div>
  `;

  container.querySelector('#seed-metrics-btn')?.addEventListener('click', () => {
    seedHistoryMetricsIfEmpty();
    ctx.toast('Демо-история добавлена');
  });
}
