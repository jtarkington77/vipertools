<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');

function fmt(d: Date) {
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 1000 || d.getFullYear() > 9999) {
    return null;
  }
  return {
    utc: d.toISOString().replace('T', ' ').replace('Z', ' UTC'),
    local: d.toString(),
    rel: rel(d),
  };
}
function rel(d: Date) {
  const diff = (d.getTime() - Date.now()) / 1000;
  const a = Math.abs(diff);
  const u: [number, string][] = [[60, 'second'], [60, 'minute'], [24, 'hour'], [365, 'day'], [1000, 'year']];
  let v = a;
  let label = 'second';
  for (const [step, name] of u) {
    if (v < step) {
      label = name;
      break;
    }
    v /= step;
    label = name;
  }
  const n = v < 10 ? v.toFixed(1) : Math.round(v).toString();
  return diff < 0 ? `${n} ${label}(s) ago` : `in ${n} ${label}(s)`;
}

const results = computed(() => {
  const raw = input.value.trim();
  if (!raw) {
    return [];
  }
  const out: { format: string; date: ReturnType<typeof fmt> }[] = [];
  const add = (format: string, d: Date) => {
    const f = fmt(d);
    if (f) {
      out.push({ format, date: f });
    }
  };

  // ISO / RFC parseable string
  if (/[a-z:]/i.test(raw)) {
    const p = Date.parse(raw);
    if (!Number.isNaN(p)) {
      add('ISO 8601 / RFC 2822 / RFC 3339', new Date(p));
    }
    // UUID v1
    const uuid = raw.match(/([0-9a-f]{8})-([0-9a-f]{4})-1([0-9a-f]{3})-/i);
    if (uuid) {
      const tl = BigInt(`0x${uuid[1]}`);
      const tm = BigInt(`0x${uuid[2]}`);
      const th = BigInt(`0x${uuid[3]}`);
      const ts = (th << 48n) | (tm << 32n) | tl; // 100-ns since 1582-10-15
      const ms = Number(ts / 10000n) - 12219292800000;
      add('UUID v1 embedded time', new Date(ms));
    }
  }

  const num = Number(raw.replace(/[^0-9.-]/g, ''));
  const isHex = /^(0x)?[0-9a-f]+$/i.test(raw) && /[a-f]/i.test(raw);
  const hexNum = isHex ? Number.parseInt(raw.replace(/^0x/i, ''), 16) : Number.NaN;

  if (Number.isFinite(num) && num !== 0) {
    const n = Math.abs(num);
    if (n < 1e11) {
      add('Unix epoch (seconds)', new Date(num * 1000));
    }
    if (n >= 1e11 && n < 1e14) {
      add('Unix epoch (milliseconds)', new Date(num));
    }
    if (n >= 1e14 && n < 1e17) {
      add('Unix epoch (microseconds)', new Date(num / 1000));
    }
    if (n >= 1e17) {
      add('Unix epoch (nanoseconds)', new Date(num / 1e6));
    }
    // Windows FILETIME (100ns since 1601-01-01)
    if (n > 1e16 && n < 1e19) {
      add('Windows FILETIME', new Date(num / 10000 - 11644473600000));
    }
    // .NET DateTime ticks (100ns since 0001-01-01)
    if (n > 5e17 && n < 1e19) {
      add('.NET DateTime ticks', new Date(num / 10000 - 62135596800000));
    }
    // Mac absolute (s since 2001-01-01)
    if (n < 1e10) {
      add('Mac/Cocoa absolute time (s since 2001)', new Date((num + 978307200) * 1000));
      add('HFS+ time (s since 1904)', new Date((num - 2082844800) * 1000));
    }
    // OLE Automation date (days since 1899-12-30)
    if (n > 1 && n < 1e6) {
      add('OLE Automation date', new Date(Math.round((num - 25569) * 86400 * 1000)));
    }
  }

  // Hex FILETIME (registry)
  if (Number.isFinite(hexNum) && hexNum > 1e16) {
    add('Windows Registry FILETIME (hex)', new Date(hexNum / 10000 - 11644473600000));
  }

  return out;
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      All conversions are computed locally.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Timestamp value" placeholder="1700000000  ·  133000000000000000  ·  0x01D9...  ·  2023-11-14T22:13:20Z" />
      <div class="hint">
        Paste any timestamp — every plausible format is decoded below.
      </div>
    </c-card>

    <c-card v-if="results.length" mt-4 :title="`${results.length} plausible interpretation(s)`">
      <div v-for="(r, i) in results" :key="i" class="row">
        <div class="fmtname">
          {{ r.format }}
        </div>
        <table class="kv">
          <tbody>
            <tr><td>UTC</td><td class="mono">{{ r.date!.utc }}</td><td><c-button size="small" variant="text" circle @click="copy(r.date!.utc, { notificationMessage: 'UTC copied' })"><icon-mdi-content-copy /></c-button></td></tr>
            <tr><td>Local</td><td class="mono">{{ r.date!.local }}</td><td /></tr>
            <tr><td>Relative</td><td class="mono rel">{{ r.date!.rel }}</td><td /></tr>
          </tbody>
        </table>
      </div>
    </c-card>
    <c-card v-else-if="input.trim()" mt-4>
      <div class="muted">
        No plausible timestamp interpretation found.
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 820px; margin: 0 auto; width: 100%; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 8px; }
.muted { color: #6f9f9b; }
.row { padding: 12px 0; border-bottom: 1px solid #082b2b; }
.fmtname { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; margin-bottom: 6px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 5px 6px; border-bottom: 1px solid #082b2b; }
.kv td:first-child { color: #6f9f9b; width: 90px; }
.mono { font-family: 'Courier New', monospace; color: #e0f0f0; word-break: break-all; }
.rel { color: #f5a623 !important; }
</style>
