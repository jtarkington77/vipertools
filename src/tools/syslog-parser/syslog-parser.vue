<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const sevFilter = ref('ALL');
const keyword = ref('');

const FAC = ['kern', 'user', 'mail', 'daemon', 'auth', 'syslog', 'lpr', 'news', 'uucp', 'cron', 'authpriv', 'ftp', 'ntp', 'audit', 'alert', 'clock', 'local0', 'local1', 'local2', 'local3', 'local4', 'local5', 'local6', 'local7'];
const SEV = ['emerg', 'alert', 'crit', 'error', 'warning', 'notice', 'info', 'debug'];

interface Row { ts: string; host: string; facility: string; severity: string; proc: string; pid: string; msg: string; hour: string }

function parseLine(line: string): Row | null {
  let m = line.match(/^<(\d+)>(\d)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(?:\S+\s+)?(.*)$/);
  if (m) {
    // RFC 5424: <PRI>VER TIMESTAMP HOST APPNAME PROCID MSGID [SD] MSG
    const pri = Number(m[1]);
    return {
      ts: m[3] === '-' ? '' : m[3],
      host: m[4],
      facility: FAC[Math.floor(pri / 8)] ?? String(Math.floor(pri / 8)),
      severity: SEV[pri % 8] ?? String(pri % 8),
      proc: m[5] === '-' ? '' : m[5],
      pid: m[6] === '-' ? '' : m[6],
      msg: m[8] ?? '',
      hour: m[3]?.slice(0, 13) ?? '',
    };
  }
  // RFC 3164: <PRI>Mmm dd hh:mm:ss HOST TAG[PID]: MSG  (PRI optional)
  m = line.match(/^(?:<(\d+)>)?(\w{3}\s+\d+\s[\d:]+)\s+(\S+)\s+([^:[\]]+?)(?:\[(\d+)\])?:\s?(.*)$/);
  if (m) {
    const pri = m[1] ? Number(m[1]) : null;
    return {
      ts: m[2],
      host: m[3],
      facility: pri !== null ? (FAC[Math.floor(pri / 8)] ?? '') : '',
      severity: pri !== null ? (SEV[pri % 8] ?? '') : 'info',
      proc: m[4].trim(),
      pid: m[5] ?? '',
      msg: m[6] ?? '',
      hour: m[2].slice(0, 9),
    };
  }
  return line.trim() ? { ts: '', host: '', facility: '', severity: 'info', proc: '', pid: '', msg: line, hour: '' } : null;
}

const rows = computed(() => input.value.split(/\r?\n/).map(parseLine).filter((r): r is Row => r !== null));

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  return rows.value.filter(r =>
    (sevFilter.value === 'ALL' || r.severity === sevFilter.value)
    && (!q || `${r.host} ${r.proc} ${r.msg}`.toLowerCase().includes(q)),
  );
});

const stats = computed(() => {
  if (!rows.value.length) {
    return null;
  }
  const sev: Record<string, number> = {};
  const proc: Record<string, number> = {};
  const host: Record<string, number> = {};
  const tl: Record<string, number> = {};
  for (const r of rows.value) {
    sev[r.severity] = (sev[r.severity] ?? 0) + 1;
    if (r.proc) {
      proc[r.proc] = (proc[r.proc] ?? 0) + 1;
    }
    if (r.host) {
      host[r.host] = (host[r.host] ?? 0) + 1;
    }
    if (r.hour) {
      tl[r.hour] = (tl[r.hour] ?? 0) + 1;
    }
  }
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const timeline = Object.entries(tl).sort();
  const max = Math.max(1, ...timeline.map(t => t[1]));
  return { total: rows.value.length, sev, topProc: top(proc), topHost: top(host), timeline: timeline.map(([k, v]) => ({ k, v, pct: Math.round((v / max) * 100) })) };
});

function exportData(kind: 'csv' | 'json') {
  if (kind === 'json') {
    copy(JSON.stringify(filtered.value, null, 2), { notificationMessage: 'JSON copied' });
    return;
  }
  const rs = [['timestamp', 'host', 'facility', 'severity', 'process', 'pid', 'message'],
    ...filtered.value.map(r => [r.ts, r.host, r.facility, r.severity, r.proc, r.pid, r.msg])];
  copy(rs.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), { notificationMessage: 'CSV copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Syslog is parsed entirely in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Syslog content (RFC 3164 or RFC 5424)" multiline :rows="8" monospace />
    </c-card>

    <template v-if="stats">
      <c-card mt-4 title="Statistics">
        <div class="sevbar">
          <span v-for="s in SEV" :key="s" v-show="stats.sev[s]" class="sv" :class="s">{{ s }}: {{ stats.sev[s] }}</span>
        </div>
        <div class="cols">
          <div>
            <div class="lbl">
              Top processes
            </div>
            <div v-for="(p, i) in stats.topProc" :key="i" class="kv">
              <span class="mono">{{ p[0] }}</span> <span class="c">{{ p[1] }}</span>
            </div>
          </div>
          <div>
            <div class="lbl">
              Top hosts
            </div>
            <div v-for="(h, i) in stats.topHost" :key="i" class="kv">
              <span class="mono">{{ h[0] }}</span> <span class="c">{{ h[1] }}</span>
            </div>
          </div>
        </div>
        <div v-if="stats.timeline.length" class="tl">
          <div class="lbl">
            Timeline
          </div>
          <div v-for="t in stats.timeline" :key="t.k" class="tlrow">
            <span class="tk">{{ t.k }}</span>
            <span class="trk"><span class="fill" :style="{ width: `${t.pct}%` }" /></span>
            <span class="tn">{{ t.v }}</span>
          </div>
        </div>
      </c-card>

      <c-card mt-3 title="Entries">
        <div class="bar">
          <c-select v-model:value="sevFilter" :options="['ALL', ...SEV].map(v => ({ label: v, value: v }))" class="w" />
          <c-input-text v-model:value="keyword" placeholder="Keyword…" class="grow" />
          <c-button size="small" @click="exportData('csv')">
            CSV
          </c-button>
          <c-button size="small" @click="exportData('json')">
            JSON
          </c-button>
        </div>
        <div class="count">
          {{ filtered.length }} / {{ stats.total }}
        </div>
        <div class="tablewrap">
          <table class="t">
            <thead><tr><th>Time</th><th>Host</th><th>Sev</th><th>Process</th><th>PID</th><th>Message</th></tr></thead>
            <tbody>
              <tr v-for="(r, i) in filtered.slice(0, 500)" :key="i">
                <td class="mono nowrap">
                  {{ r.ts || '—' }}
                </td>
                <td class="mono">
                  {{ r.host || '—' }}
                </td>
                <td><span class="sv mini" :class="r.severity">{{ r.severity }}</span></td>
                <td class="mono">
                  {{ r.proc || '—' }}
                </td>
                <td class="mono">
                  {{ r.pid || '—' }}
                </td>
                <td class="msg">
                  {{ r.msg }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1080px; margin: 0 auto; width: 100%; }
.sevbar { display: flex; gap: 8px; flex-wrap: wrap; }
.sv { font-size: 12px; padding: 2px 9px; border-radius: 999px; border: 1px solid #0a3a3a; color: #6f9f9b; }
.sv.emerg, .sv.alert, .sv.crit, .sv.error { color: #ff5c7c; border-color: #ff5c7c; }
.sv.warning { color: #f5a623; border-color: #f5a623; }
.sv.notice, .sv.info { color: #00d4c8; border-color: #00d4c8; }
.sv.mini { font-size: 11px; padding: 1px 7px; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 14px; }
.lbl { color: #6f9f9b; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
.kv { font-size: 13px; display: flex; justify-content: space-between; border-bottom: 1px solid #082b2b; padding: 3px 0; }
.kv .mono { font-family: 'Courier New', monospace; color: #e0f0f0; }
.kv .c { color: #00d4c8; font-family: 'Courier New', monospace; }
.tl { margin-top: 14px; }
.tlrow { display: flex; align-items: center; gap: 10px; padding: 2px 0; }
.tk { width: 130px; flex: none; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; }
.trk { flex: 1; height: 10px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 5px; overflow: hidden; }
.fill { display: block; height: 100%; background: #00d4c8; }
.tn { width: 44px; text-align: right; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.bar .w { width: 130px; }
.bar .grow { flex: 1; min-width: 160px; }
.count { color: #6f9f9b; font-size: 12px; margin: 8px 0; font-family: 'Courier New', monospace; }
.tablewrap { overflow: auto; max-height: 60vh; }
.t { width: 100%; border-collapse: collapse; font-size: 12px; }
.t th { position: sticky; top: 0; background: #031212; text-align: left; color: #00d4c8; padding: 7px 8px; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 6px 8px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: top; }
.mono { font-family: 'Courier New', monospace; }
.nowrap { white-space: nowrap; }
.msg { word-break: break-word; }
</style>
