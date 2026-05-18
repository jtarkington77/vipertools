<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const outFmt = ref('iso');
const tz = ref('UTC');

const fmtOpts = [
  { label: 'ISO 8601 (UTC)', value: 'iso' },
  { label: 'ISO 8601 (local TZ)', value: 'isolocal' },
  { label: 'Unix epoch (s)', value: 'epoch' },
  { label: 'Unix epoch (ms)', value: 'epochms' },
  { label: 'RFC 2822', value: 'rfc2822' },
];
const tzOpts = ['UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'].map(v => ({ label: v, value: v }));

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

interface Hit { raw: string; from: string; date: Date }

// Ordered detectors. Each returns a Date or null.
const DETECTORS: { name: string; re: RegExp; parse: (m: RegExpExecArray) => Date | null }[] = [
  { name: 'ISO 8601', re: /\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b/g, parse: m => new Date(m[0].replace(' ', 'T')) },
  { name: 'Unix ms', re: /\b\d{13}\b/g, parse: m => new Date(Number(m[0])) },
  { name: 'Unix s', re: /\b\d{10}\b/g, parse: m => new Date(Number(m[0]) * 1000) },
  { name: 'Apache/CLF', re: /\[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-]\d{4})\]/g, parse: (m) => {
    const d = new Date(Date.UTC(+m[3], MONTHS[m[2].toLowerCase()] ?? 0, +m[1], +m[4], +m[5], +m[6]));
    const off = (Number(m[7].slice(1, 3)) * 60 + Number(m[7].slice(3))) * (m[7][0] === '-' ? 1 : -1);
    return new Date(d.getTime() + off * 60000);
  } },
  { name: 'RFC 2822', re: /\b\w{3}, \d{1,2} \w{3} \d{4} \d{2}:\d{2}:\d{2} (?:[+-]\d{4}|GMT|UTC)\b/g, parse: m => new Date(m[0]) },
  { name: 'Syslog (RFC3164)', re: /\b(\w{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\b/g, parse: (m) => {
    const y = new Date().getUTCFullYear();
    const mo = MONTHS[m[1].toLowerCase()];
    return mo === undefined ? null : new Date(Date.UTC(y, mo, +m[2], +m[3], +m[4], +m[5]));
  } },
  { name: 'Windows EVT', re: /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z\b/g, parse: m => new Date(m[0]) },
];

function fmtDate(d: Date): string {
  if (Number.isNaN(d.getTime())) {
    return '(invalid)';
  }
  switch (outFmt.value) {
    case 'epoch': return String(Math.floor(d.getTime() / 1000));
    case 'epochms': return String(d.getTime());
    case 'rfc2822': return d.toUTCString();
    case 'isolocal':
      try {
        return new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'medium', timeZone: tz.value }).format(d).replace(' ', 'T') + ` ${tz.value}`;
      }
      catch { return d.toISOString(); }
    default: return d.toISOString();
  }
}

const result = computed(() => {
  const text = input.value;
  if (!text.trim()) {
    return null;
  }
  const fromCounts: Record<string, number> = {};
  let converted = 0;
  // Mark already-claimed spans to avoid double-matching (e.g. ISO vs Unix substring)
  const claimed: [number, number][] = [];
  function overlaps(s: number, e: number) {
    return claimed.some(([a, b]) => s < b && e > a);
  }
  let out = text;
  // Build replacement list across detectors in priority order
  const repl: { s: number; e: number; val: string }[] = [];
  for (const det of DETECTORS) {
    det.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    // eslint-disable-next-line no-cond-assign
    while ((m = det.re.exec(text)) !== null) {
      const s = m.index;
      const e = s + m[0].length;
      if (overlaps(s, e)) {
        continue;
      }
      const d = det.parse(m);
      if (!d || Number.isNaN(d.getTime())) {
        continue;
      }
      claimed.push([s, e]);
      repl.push({ s, e, val: fmtDate(d) });
      fromCounts[det.name] = (fromCounts[det.name] ?? 0) + 1;
      converted++;
    }
  }
  repl.sort((a, b) => b.s - a.s);
  for (const r of repl) {
    out = out.slice(0, r.s) + r.val + out.slice(r.e);
  }
  return { out, converted, fromCounts: Object.entries(fromCounts).sort((a, b) => b[1] - a[1]) };
});
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Timestamps are detected and rewritten entirely in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Log content (mixed timestamp formats)" multiline :rows="8" monospace />
      <div class="bar">
        <c-select v-model:value="outFmt" :options="fmtOpts" label="Output format" class="w" />
        <c-select v-if="outFmt === 'isolocal'" v-model:value="tz" :options="tzOpts" label="Timezone" class="w" />
      </div>
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Detected & converted">
        <div class="meta">
          Converted <b>{{ result.converted }}</b> timestamp(s)
          <span v-if="result.fromCounts.length"> from: {{ result.fromCounts.map(f => `${f[0]} (${f[1]})`).join(', ') }}</span>
        </div>
      </c-card>
      <c-card mt-3 title="Normalized log">
        <pre class="out">{{ result.out }}</pre>
        <c-button size="small" mt-2 @click="copy(result.out, { notificationMessage: 'Normalized log copied' })">
          Copy
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 920px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
.bar .w { width: 220px; }
.meta { color: #6f9f9b; font-size: 13px; }
.meta b { color: #00d4c8; font-family: 'Courier New', monospace; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 400px; overflow: auto; }
</style>
