<script setup lang="ts">
import { computed, ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const domain = ref('');
const loading = ref(false);
const error = ref('');
const whois = ref<any>(null);
const dns = ref<any>(null);
const ssl = ref<any>(null);
const backendNote = ref('');

function clean(d: string) {
  return d.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase();
}

async function run() {
  error.value = '';
  backendNote.value = '';
  whois.value = dns.value = ssl.value = null;
  const d = clean(domain.value);
  if (!d || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d)) {
    error.value = 'Enter a valid domain (e.g. example.com).';
    return;
  }
  loading.value = true;
  const fails: string[] = [];
  await Promise.all([
    networkApi('/whois', { domain: d }).then(r => (whois.value = r)).catch((e) => { fails.push(`whois: ${e?.message ?? e}`); }),
    networkApi('/dns', { domain: d }).then(r => (dns.value = r)).catch((e) => { fails.push(`dns: ${e?.message ?? e}`); }),
    networkApi('/ssl-info', { domain: d }).then(r => (ssl.value = r)).catch((e) => { fails.push(`ssl: ${e?.message ?? e}`); }),
  ]);
  if (fails.length) {
    backendNote.value = `Some backend lookups are unavailable in the current network-utils-ws build: ${fails.join(' · ')}`;
  }
  loading.value = false;
}

function parseDate(v: any): number | null {
  if (!v) {
    return null;
  }
  const t = Date.parse(typeof v === 'string' ? v : String(v));
  return Number.isNaN(t) ? null : t;
}
const created = computed(() => parseDate(whois.value?.created ?? whois.value?.creationDate ?? whois.value?.created_date));
const expires = computed(() => parseDate(whois.value?.expires ?? whois.value?.expiryDate ?? whois.value?.expiration_date));
const ageDays = computed(() => (created.value ? Math.floor((Date.now() - created.value) / 864e5) : null));
const expiryDays = computed(() => (expires.value ? Math.floor((expires.value - Date.now()) / 864e5) : null));
const flags = computed(() => {
  const f: { level: string; msg: string }[] = [];
  if (ageDays.value !== null && ageDays.value < 30) {
    f.push({ level: 'high', msg: `Newly registered domain — only ${ageDays.value} day(s) old` });
  }
  if (expiryDays.value !== null && expiryDays.value < 30) {
    f.push({ level: 'med', msg: `Domain expires soon — ${expiryDays.value} day(s) left` });
  }
  return f;
});
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="row">
        <c-input-text v-model:value="domain" label="Domain" placeholder="example.com" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Checking…' : 'Check' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-2>
        {{ error }}
      </c-alert>
      <c-alert v-if="backendNote" type="warning" title="Backend limitation" mt-2>
        {{ backendNote }}
      </c-alert>
    </c-card>

    <template v-if="whois || dns || ssl">
      <c-alert v-for="(f, i) in flags" :key="i" :type="f.level === 'high' ? 'error' : 'warning'" mt-3>
        {{ f.msg }}
      </c-alert>

      <c-card mt-3 title="WHOIS summary">
        <table v-if="whois" class="kv">
          <tbody>
            <tr><td>Registrar</td><td>{{ whois.registrar || '—' }}</td></tr>
            <tr><td>Created</td><td class="mono">{{ whois.created || whois.creationDate || '—' }} <span v-if="ageDays!==null" class="muted">({{ ageDays }} d old)</span></td></tr>
            <tr><td>Expires</td><td class="mono">{{ whois.expires || whois.expiryDate || '—' }} <span v-if="expiryDays!==null" class="muted">({{ expiryDays }} d left)</span></td></tr>
            <tr><td>Nameservers</td><td class="mono">{{ (whois.nameservers || whois.nameServers || []).join?.(', ') || whois.nameservers || '—' }}</td></tr>
          </tbody>
        </table>
        <div v-else class="muted">
          Unavailable.
        </div>
      </c-card>

      <c-card mt-3 title="DNS records">
        <pre v-if="dns" class="out">{{ typeof dns === 'string' ? dns : JSON.stringify(dns, null, 2) }}</pre>
        <div v-else class="muted">
          Unavailable.
        </div>
      </c-card>

      <c-card mt-3 title="SSL certificate">
        <table v-if="ssl" class="kv">
          <tbody>
            <tr><td>Issuer</td><td>{{ ssl.issuer || '—' }}</td></tr>
            <tr><td>Expires</td><td class="mono">{{ ssl.validTo || ssl.expires || '—' }}</td></tr>
            <tr><td>SANs</td><td class="mono">{{ (ssl.sans || ssl.subjectAltName || []).join?.(', ') || ssl.sans || '—' }}</td></tr>
          </tbody>
        </table>
        <div v-else class="muted">
          Unavailable.
        </div>
      </c-card>

      <c-card mt-3 title="Deeper investigation">
        <div class="links">
          <c-link :href="`https://www.shodan.io/search?query=hostname:${clean(domain)}`" target="_blank">
            Shodan
          </c-link>
          <c-link :href="`https://www.virustotal.com/gui/domain/${clean(domain)}`" target="_blank">
            VirusTotal
          </c-link>
          <c-link :href="`https://urlscan.io/domain/${clean(domain)}`" target="_blank">
            URLScan.io
          </c-link>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.muted { color: #6f9f9b; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #6f9f9b; width: 28%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 260px; overflow: auto; }
.links { display: flex; gap: 18px; flex-wrap: wrap; }
</style>
