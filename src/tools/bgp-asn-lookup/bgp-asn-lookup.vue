<script setup lang="ts">
import { ref } from 'vue';

const query = ref('');
const loading = ref(false);
const error = ref('');
const result = ref<any>(null);

async function run() {
  error.value = '';
  result.value = null;
  const q = query.value.trim();
  if (!q) {
    error.value = 'Enter an IP address or ASN (e.g. 8.8.8.8 or AS15169).';
    return;
  }
  loading.value = true;
  try {
    const isAsn = /^as?\d+$/i.test(q);
    if (isAsn) {
      const asn = q.replace(/^as/i, '');
      const r = await (await fetch(`https://stat.ripe.net/data/as-overview/data.json?resource=AS${asn}`)).json();
      result.value = {
        type: 'asn',
        asn: `AS${asn}`,
        holder: r?.data?.holder ?? '—',
        announced: r?.data?.announced,
        block: r?.data?.block?.resource ?? '—',
      };
    }
    else {
      const r = await (await fetch(`https://stat.ripe.net/data/network-info/data.json?resource=${encodeURIComponent(q)}`)).json();
      const asns: string[] = r?.data?.asns ?? [];
      let holder = '—';
      if (asns[0]) {
        const o = await (await fetch(`https://stat.ripe.net/data/as-overview/data.json?resource=AS${asns[0]}`)).json();
        holder = o?.data?.holder ?? '—';
      }
      result.value = {
        type: 'ip',
        ip: q,
        prefix: r?.data?.prefix ?? '—',
        asns: asns.map(a => `AS${a}`).join(', ') || '—',
        holder,
      };
    }
  }
  catch (e: any) {
    error.value = `RIPEstat request failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-card>
      <p class="hint">
        Powered by <c-link href="https://stat.ripe.net/" target="_blank">
          RIPEstat
        </c-link> — no API key required.
      </p>
      <div class="row">
        <c-input-text v-model:value="query" label="IP address or ASN" placeholder="8.8.8.8 or AS15169" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Looking up…' : 'Look up' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="result" mt-4 title="Routing information">
      <table class="kv">
        <tbody>
          <template v-if="result.type === 'ip'">
            <tr><td>IP</td><td class="mono">{{ result.ip }}</td></tr>
            <tr><td>Announced prefix</td><td class="mono">{{ result.prefix }}</td></tr>
            <tr><td>Origin ASN(s)</td><td class="mono">{{ result.asns }}</td></tr>
            <tr><td>AS holder</td><td>{{ result.holder }}</td></tr>
          </template>
          <template v-else>
            <tr><td>ASN</td><td class="mono">{{ result.asn }}</td></tr>
            <tr><td>AS name</td><td>{{ result.holder }}</td></tr>
            <tr><td>Announced</td><td>{{ result.announced ? 'yes' : 'no' }}</td></tr>
            <tr><td>Parent block</td><td class="mono">{{ result.block }}</td></tr>
          </template>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.hint { color: #6f9f9b; font-size: 13px; margin: 0 0 12px; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 8px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 40%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
</style>
