<script setup lang="ts">
import { computed, ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const host = ref('');
const count = ref('4');
const countOpts = [1, 2, 3, 4, 5, 10].map(n => ({ label: String(n), value: String(n) }));
const loading = ref(false);
const error = ref('');
const raw = ref<any>(null);

async function run() {
  error.value = '';
  raw.value = null;
  const h = host.value.trim();
  if (!h) {
    error.value = 'Enter a hostname or IP address.';
    return;
  }
  const c = Math.min(10, Math.max(1, Number(count.value) || 4));
  loading.value = true;
  try {
    raw.value = await networkApi('/ping', { host: h, count: c });
  }
  catch (e: any) {
    error.value = e?.message ?? 'Ping failed.';
  }
  finally {
    loading.value = false;
  }
}

function pick(o: any, keys: string[]): any {
  for (const k of keys) {
    if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') {
      return o[k];
    }
  }
  return undefined;
}

// Normalise whatever the backend returns into a structured summary or text —
// never a raw JSON.stringify dump.
const parsed = computed(() => {
  const r = raw.value;
  if (r == null) {
    return null;
  }
  if (typeof r === 'string') {
    return { kind: 'text' as const, text: r };
  }
  if (typeof r === 'object') {
    if (typeof r.output === 'string' || typeof r.stdout === 'string') {
      return { kind: 'text' as const, text: r.output ?? r.stdout };
    }
    const sent = pick(r, ['packetsSent', 'transmitted', 'sent', 'tx']);
    const recv = pick(r, ['packetsReceived', 'received', 'recv', 'rx']);
    let loss = pick(r, ['packetLoss', 'loss', 'packetLossPercent', 'lossPercent']);
    if (loss === undefined && sent !== undefined && recv !== undefined && Number(sent) > 0) {
      loss = `${Math.round(((Number(sent) - Number(recv)) / Number(sent)) * 100)}%`;
    }
    if (typeof loss === 'number') {
      loss = `${loss}%`;
    }
    const rttObj = r.rtt ?? r.times ?? r.timing ?? r;
    const summary = {
      host: pick(r, ['host', 'target', 'address', 'ip']) ?? host.value.trim(),
      sent,
      recv,
      loss,
      min: pick(rttObj, ['min', 'rttMin', 'minimum']),
      avg: pick(rttObj, ['avg', 'rttAvg', 'average', 'mean']),
      max: pick(rttObj, ['max', 'rttMax', 'maximum']),
    };
    if (summary.sent !== undefined || summary.avg !== undefined) {
      return { kind: 'summary' as const, summary };
    }
    // Recognisable object, unexpected shape — render as key/value, not raw JSON.
    return {
      kind: 'kv' as const,
      rows: Object.entries(r).map(([k, v]) => ({
        k,
        v: typeof v === 'object' ? JSON.stringify(v) : String(v),
      })),
    };
  }
  return { kind: 'text' as const, text: String(r) };
});
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="row">
        <c-input-text v-model:value="host" label="Host / IP" placeholder="example.com or 1.1.1.1" class="grow" @keyup.enter="run" />
        <c-select v-model:value="count" :options="countOpts" label="Count" class="w-c" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Pinging…' : 'Ping' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" title="Error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="parsed" mt-4 title="Result">
      <table v-if="parsed.kind === 'summary'" class="kv">
        <tbody>
          <tr><td>Host</td><td class="mono">{{ parsed.summary.host }}</td></tr>
          <tr><td>Packets sent</td><td class="mono">{{ parsed.summary.sent ?? '—' }}</td></tr>
          <tr><td>Packets received</td><td class="mono">{{ parsed.summary.recv ?? '—' }}</td></tr>
          <tr><td>Packet loss</td><td class="mono">{{ parsed.summary.loss ?? '—' }}</td></tr>
          <tr><td>RTT min</td><td class="mono">{{ parsed.summary.min ?? '—' }}</td></tr>
          <tr><td>RTT avg</td><td class="mono">{{ parsed.summary.avg ?? '—' }}</td></tr>
          <tr><td>RTT max</td><td class="mono">{{ parsed.summary.max ?? '—' }}</td></tr>
        </tbody>
      </table>
      <table v-else-if="parsed.kind === 'kv'" class="kv">
        <tbody>
          <tr v-for="rowitem in parsed.rows" :key="rowitem.k"><td>{{ rowitem.k }}</td><td class="mono">{{ rowitem.v }}</td></tr>
        </tbody>
      </table>
      <pre v-else class="out">{{ parsed.text }}</pre>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.grow { flex: 1 1 240px; }
.w-c { width: 130px; flex: none; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 40%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; overflow: auto; white-space: pre-wrap; word-break: break-word; }
</style>
