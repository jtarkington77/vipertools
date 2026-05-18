<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const levelFilter = ref('ALL');
const keyword = ref('');

interface Row { ts: string; level: string; source: string; message: string }

function detect(lines: string[]): string {
  const s = lines.find(l => l.trim()) ?? '';
  if (/^\s*[{[]/.test(s)) {
    return 'JSON';
  }
  if (/^\S+ \S+ \S+ \[\d{2}\/\w{3}\/\d{4}/.test(s)) {
    return 'Apache/Nginx access';
  }
  if (/^\[\w{3} \w{3} \d+ [\d:]+ \d{4}\]/.test(s) || /\[(error|warn|notice)\]/i.test(s)) {
    return 'Apache/Nginx error';
  }
  if (/^<\d+>\d /.test(s)) {
    return 'Syslog (RFC 5424)';
  }
  if (/^\w{3}\s+\d+\s[\d:]+\s\S+\s/.test(s)) {
    return 'Syslog (RFC 3164) / auth.log';
  }
  if (/\b(ERROR|WARN|INFO|DEBUG|TRACE|FATAL)\b/.test(s)) {
    return 'Generic app log';
  }
  return 'Unknown / plain';
}

function levelOf(line: string): string {
  const m = line.match(/\b(FATAL|ERROR|ERR|WARN(?:ING)?|INFO|DEBUG|TRACE|NOTICE|CRIT(?:ICAL)?)\b/i);
  if (!m) {
    return /\b[45]\d\d\b/.test(line) ? 'ERROR' : 'INFO';
  }
  const v = m[1].toUpperCase();
  if (v.startsWith('ERR') || v === 'FATAL' || v.startsWith('CRIT')) {
    return 'ERROR';
  }
  if (v.startsWith('WARN')) {
    return 'WARN';
  }
  if (v === 'DEBUG' || v === 'TRACE') {
    return 'DEBUG';
  }
  return 'INFO';
}

const parsed = computed(() => {
  const lines = input.value.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) {
    return null;
  }
  const fmt = detect(lines);
  const rows: Row[] = [];
  for (const line of lines) {
    if (fmt === 'JSON') {
      try {
        const j = JSON.parse(line);
        rows.push({
          ts: String(j.timestamp ?? j.time ?? j['@timestamp'] ?? j.ts ?? ''),
          level: String(j.level ?? j.severity ?? j.lvl ?? '').toUpperCase() || levelOf(line),
          source: String(j.logger ?? j.source ?? j.service ?? j.component ?? ''),
          message: String(j.message ?? j.msg ?? JSON.stringify(j)),
        });
        continue;
      }
      catch { /* fall through */ }
    }
    const tsM = line.match(/\d{4}-\d{2}-\d{2}[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?|\w{3}\s+\d+\s[\d:]+|\[\d{2}\/\w{3}\/\d{4}:[\d:]+ [+-]\d{4}\]/);
    const srcM = line.match(/\s(\S+?)\[\d+\]:|\s(\d{1,3}(?:\.\d{1,3}){3})\s|\b([\w.-]+\.\w+)\b/);
    rows.push({
      ts: tsM ? tsM[0].replace(/[[\]]/g, '') : '',
      level: levelOf(line),
      source: srcM ? (srcM[1] ?? srcM[2] ?? '') : '',
      message: line.length > 400 ? `${line.slice(0, 400)}…` : line,
    });
  }
  return { fmt, rows };
});

const filtered = computed(() => {
  if (!parsed.value) {
    return [];
  }
  const q = keyword.value.trim().toLowerCase();
  return parsed.value.rows.filter(r =>
    (levelFilter.value === 'ALL' || r.level === levelFilter.value)
    && (!q || `${r.ts} ${r.level} ${r.source} ${r.message}`.toLowerCase().includes(q)),
  );
});

const stats = computed(() => {
  if (!parsed.value) {
    return null;
  }
  const c: Record<string, number> = {};
  const topErr: Record<string, number> = {};
  for (const r of parsed.value.rows) {
    c[r.level] = (c[r.level] ?? 0) + 1;
    if (r.level === 'ERROR') {
      const key = r.message.replace(/\d+/g, '#').slice(0, 80);
      topErr[key] = (topErr[key] ?? 0) + 1;
    }
  }
  return {
    total: parsed.value.rows.length,
    error: c.ERROR ?? 0,
    warn: c.WARN ?? 0,
    info: c.INFO ?? 0,
    debug: c.DEBUG ?? 0,
    topErrors: Object.entries(topErr).sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
});

function exportCsv() {
  const rows = [['timestamp', 'level', 'source', 'message'], ...filtered.value.map(r => [r.ts, r.level, r.source, r.message])];
  copy(rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), { notificationMessage: 'CSV copied' });
}
function exportJson() {
  copy(JSON.stringify(filtered.value, null, 2), { notificationMessage: 'JSON copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Logs are parsed entirely in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Raw log content" multiline :rows="8" monospace />
    </c-card>

    <template v-if="parsed && stats">
      <c-card mt-4 title="Statistics">
        <div class="meta">
          Detected format: <b>{{ parsed.fmt }}</b> · Lines: <b>{{ stats.total }}</b> ·
          <span class="err">ERROR {{ stats.error }}</span> · <span class="wn">WARN {{ stats.warn }}</span> ·
          INFO {{ stats.info }} · DEBUG {{ stats.debug }}
        </div>
        <div v-if="stats.topErrors.length" class="toperr">
          <div class="lbl">
            Top error patterns
          </div>
          <div v-for="(e, i) in stats.topErrors" :key="i" class="te">
            <span class="cnt">{{ e[1] }}×</span> <code>{{ e[0] }}</code>
          </div>
        </div>
      </c-card>

      <c-card mt-3 title="Filter & table">
        <div class="bar">
          <c-select v-model:value="levelFilter" :options="['ALL', 'ERROR', 'WARN', 'INFO', 'DEBUG'].map(v => ({ label: v, value: v }))" class="w" />
          <c-input-text v-model:value="keyword" placeholder="Keyword search…" class="grow" />
          <c-button size="small" @click="exportCsv">
            CSV
          </c-button>
          <c-button size="small" @click="exportJson">
            JSON
          </c-button>
        </div>
        <div class="count">
          {{ filtered.length }} / {{ stats.total }} rows
        </div>
        <div class="tablewrap">
          <table class="t">
            <thead><tr><th>Time</th><th>Level</th><th>Source</th><th>Message</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in filtered.slice(0, 500)" :key="i">
                <td class="mono nowrap">
                  {{ r.ts || '—' }}
                </td>
                <td><span class="lv" :class="r.level.toLowerCase()">{{ r.level }}</span></td>
                <td class="mono">
                  {{ r.source || '—' }}
                </td>
                <td class="msg">
                  {{ r.message }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="filtered.length > 500" class="muted">
          Showing first 500 of {{ filtered.length }} (export for the full set).
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1080px; margin: 0 auto; width: 100%; }
.meta { color: #6f9f9b; font-size: 13px; }
.meta b { color: #00d4c8; font-family: 'Courier New', monospace; }
.err { color: #ff5c7c; }
.wn { color: #f5a623; }
.toperr { margin-top: 12px; }
.lbl { color: #6f9f9b; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
.te { font-size: 13px; margin-top: 4px; }
.cnt { color: #ff5c7c; font-family: 'Courier New', monospace; }
.te code { color: #e0f0f0; font-family: 'Courier New', monospace; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.bar .w { width: 130px; }
.bar .grow { flex: 1; min-width: 160px; }
.count { color: #6f9f9b; font-size: 12px; margin: 8px 0; font-family: 'Courier New', monospace; }
.tablewrap { overflow-x: auto; max-height: 60vh; overflow-y: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 12px; }
.t th { position: sticky; top: 0; background: #031212; text-align: left; color: #00d4c8; padding: 7px 8px; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 6px 8px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: top; }
.mono { font-family: 'Courier New', monospace; }
.nowrap { white-space: nowrap; }
.msg { word-break: break-word; }
.lv { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid; }
.lv.error { color: #ff5c7c; border-color: #ff5c7c; }
.lv.warn { color: #f5a623; border-color: #f5a623; }
.lv.info { color: #00d4c8; border-color: #00d4c8; }
.lv.debug { color: #6f9f9b; border-color: #6f9f9b; }
.muted { color: #6f9f9b; font-size: 12px; margin-top: 8px; }
</style>
