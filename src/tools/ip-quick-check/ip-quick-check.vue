<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const abuseKey = useStorage('vipertools-abuseipdb-key', ''); // shared with ip-reputation-checker

const ip = ref('');
const loading = ref(false);
const error = ref('');
const geo = ref<any>(null);
const asn = ref<any>(null);
const abuse = ref<any>(null);
const note = ref('');

function classify(addr: string): string | null {
  const m = addr.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) {
    return addr.includes(':') ? (/^(fe80|fc|fd|::1)/i.test(addr) ? 'private/link-local IPv6' : null) : 'invalid';
  }
  const o = m.slice(1).map(Number);
  if (o.some(x => x > 255)) {
    return 'invalid';
  }
  if (o[0] === 10 || (o[0] === 172 && o[1] >= 16 && o[1] <= 31) || (o[0] === 192 && o[1] === 168)) {
    return 'private (RFC1918)';
  }
  if (o[0] === 127) {
    return 'loopback';
  }
  if (o[0] === 169 && o[1] === 254) {
    return 'link-local';
  }
  if (o[0] === 0 || o[0] >= 224) {
    return 'bogon / reserved';
  }
  return 'public';
}
const ipClass = computed(() => (ip.value.trim() ? classify(ip.value.trim()) : null));

async function run() {
  error.value = '';
  note.value = '';
  geo.value = asn.value = abuse.value = null;
  const v = ip.value.trim();
  if (!v) {
    error.value = 'Enter an IP address.';
    return;
  }
  if (ipClass.value === 'invalid') {
    error.value = 'Not a valid IP address.';
    return;
  }
  if (ipClass.value && !['public'].includes(ipClass.value)) {
    note.value = `This is a ${ipClass.value} address — external lookups will not return meaningful data.`;
  }
  loading.value = true;
  // ip-api.com free tier is HTTP-only (mixed-content blocked on HTTPS); using
  // the HTTPS+CORS-friendly ipwho.is and RIPEstat instead.
  const tasks: Promise<void>[] = [];
  tasks.push((async () => {
    try {
      const r = await fetch(`https://ipwho.is/${encodeURIComponent(v)}`);
      const j = await r.json();
      geo.value = j?.success === false ? { error: j.message } : j;
    }
    catch (e: any) {
      geo.value = { error: e?.message ?? 'geo lookup failed' };
    }
  })());
  tasks.push((async () => {
    try {
      const r = await fetch(`https://stat.ripe.net/data/network-info/data.json?resource=${encodeURIComponent(v)}`);
      const j = await r.json();
      asn.value = j?.data ?? { error: 'no data' };
    }
    catch (e: any) {
      asn.value = { error: e?.message ?? 'ASN lookup failed' };
    }
  })());
  if (abuseKey.value.trim()) {
    tasks.push((async () => {
      try {
        const r = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(v)}&maxAgeInDays=90`, {
          headers: { Key: abuseKey.value.trim(), Accept: 'application/json' },
        });
        abuse.value = r.ok ? (await r.json()).data : { error: `HTTP ${r.status}` };
      }
      catch (e: any) {
        abuse.value = { error: `${e?.message ?? 'failed'} (CORS may block direct browser calls)` };
      }
    })());
  }
  await Promise.all(tasks);
  loading.value = false;
}

const summaryText = computed(() => {
  const g = geo.value;
  const a = asn.value;
  return [
    `IP: ${ip.value.trim()}`,
    `Class: ${ipClass.value}`,
    g && !g.error ? `Geo: ${g.city ?? '?'}, ${g.country ?? '?'} (${g.connection?.org ?? g.org ?? '?'})` : 'Geo: n/a',
    a && a.prefix ? `Prefix: ${a.prefix}  ASNs: ${(a.asns || []).join(', ')}` : 'ASN: n/a',
    abuse.value && !abuse.value.error ? `AbuseIPDB: ${abuse.value.abuseConfidenceScore}%` : '',
  ].filter(Boolean).join('\n');
});
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="row">
        <c-input-text v-model:value="ip" label="IP address" placeholder="8.8.8.8" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Checking…' : 'Check' }}
        </c-button>
      </div>
      <div v-if="ipClass" class="cls" :class="ipClass === 'public' ? 'ok' : 'warn'">
        Classification: {{ ipClass }}
      </div>
      <c-alert v-if="note" type="warning" mt-2>
        {{ note }}
      </c-alert>
      <c-alert v-if="error" type="error" mt-2>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="geo || asn">
      <c-card mt-4 title="Geolocation (ipwho.is)">
        <div v-if="geo?.error" class="muted">
          {{ geo.error }}
        </div>
        <table v-else-if="geo" class="kv">
          <tbody>
            <tr><td>Country</td><td>{{ geo.country }} ({{ geo.country_code }})</td></tr>
            <tr><td>Region / City</td><td>{{ geo.region }} / {{ geo.city }}</td></tr>
            <tr><td>Lat / Lon</td><td class="mono">{{ geo.latitude }}, {{ geo.longitude }}</td></tr>
            <tr><td>ISP / Org</td><td>{{ geo.connection?.isp || geo.connection?.org || '—' }}</td></tr>
            <tr><td>Timezone</td><td>{{ geo.timezone?.id || '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card mt-3 title="ASN / Network (RIPEstat)">
        <div v-if="asn?.error" class="muted">
          {{ asn.error }}
        </div>
        <table v-else-if="asn" class="kv">
          <tbody>
            <tr><td>Prefix</td><td class="mono">{{ asn.prefix || '—' }}</td></tr>
            <tr><td>ASNs</td><td class="mono">{{ (asn.asns || []).join(', ') || '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card v-if="abuse" mt-3 title="AbuseIPDB (your stored key)">
        <div v-if="abuse.error" class="muted">
          {{ abuse.error }}
        </div>
        <table v-else class="kv">
          <tbody>
            <tr><td>Abuse score</td><td class="mono">{{ abuse.abuseConfidenceScore }}%</td></tr>
            <tr><td>Total reports</td><td class="mono">{{ abuse.totalReports }}</td></tr>
            <tr><td>Usage type</td><td>{{ abuse.usageType || '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card mt-3 title="Deeper investigation">
        <div class="links">
          <c-link :href="`https://www.shodan.io/host/${ip.trim()}`" target="_blank">
            Shodan
          </c-link>
          <c-link :href="`https://www.virustotal.com/gui/ip-address/${ip.trim()}`" target="_blank">
            VirusTotal
          </c-link>
          <c-link :href="`https://www.abuseipdb.com/check/${ip.trim()}`" target="_blank">
            AbuseIPDB
          </c-link>
        </div>
        <div class="acts">
          <c-button size="small" @click="copy(ip.trim(), { notificationMessage: 'IP copied' })">
            Copy IP
          </c-button>
          <c-button size="small" @click="copy(summaryText, { notificationMessage: 'Summary copied' })">
            Copy results
          </c-button>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.cls { margin-top: 10px; font-family: 'Courier New', monospace; font-size: 13px; }
.cls.ok { color: #1fbf75; }
.cls.warn { color: #f5a623; }
.muted { color: #6f9f9b; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 35%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.links { display: flex; gap: 18px; flex-wrap: wrap; margin-bottom: 10px; }
.acts { display: flex; gap: 10px; }
</style>
