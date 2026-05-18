<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const domain = ref('');
const loading = ref(false);
const error = ref('');
const rows = ref<any[]>([]);

async function run() {
  error.value = '';
  rows.value = [];
  const d = domain.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!d) {
    error.value = 'Enter a domain (wildcards like *.example.com are supported).';
    return;
  }
  loading.value = true;
  try {
    const res = await fetch(`https://crt.sh/?q=${encodeURIComponent(d)}&output=json`);
    if (!res.ok) {
      throw new Error(`crt.sh returned HTTP ${res.status}`);
    }
    rows.value = await res.json();
  }
  catch (e: any) {
    error.value = `crt.sh query failed: ${e?.message ?? e}. crt.sh is occasionally rate-limited or slow — retry shortly.`;
  }
  finally {
    loading.value = false;
  }
}

const subdomains = computed(() => {
  const set = new Set<string>();
  for (const r of rows.value) {
    for (const n of String(r.name_value ?? '').split('\n')) {
      const v = n.trim().toLowerCase().replace(/^\*\./, '');
      if (v) {
        set.add(v);
      }
    }
  }
  return [...set].sort();
});

const certs = computed(() => rows.value.slice(0, 200).map(r => ({
  name: r.common_name || r.name_value,
  issuer: r.issuer_name,
  notBefore: r.not_before,
  notAfter: r.not_after,
  logged: r.entry_timestamp,
})));

function exportTxt() {
  copy(subdomains.value.join('\n'), { notificationMessage: `${subdomains.value.length} subdomains copied` });
}
function exportCsv() {
  copy(`subdomain\n${subdomains.value.join('\n')}`, { notificationMessage: 'CSV copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Public CT log query" mb-3>
      Queries the public, CORS-friendly crt.sh API directly from your browser. Only the domain is sent to crt.sh.
    </c-alert>

    <c-card>
      <div class="row">
        <c-input-text v-model:value="domain" label="Domain" placeholder="example.com  or  %.example.com" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Querying crt.sh…' : 'Search' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-2>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="rows.length">
      <c-card mt-4 :title="`Subdomains discovered (${subdomains.length})`">
        <div class="acts">
          <c-button size="small" @click="exportTxt">
            Copy list (text)
          </c-button>
          <c-button size="small" @click="exportCsv">
            Copy as CSV
          </c-button>
        </div>
        <pre class="out">{{ subdomains.join('\n') }}</pre>
      </c-card>

      <c-card mt-3 :title="`Certificates (showing ${certs.length} of ${rows.length})`">
        <div v-for="(c, i) in certs" :key="i" class="cert">
          <div class="cn">
            {{ c.name }}
          </div>
          <div class="cmeta">
            <span>Issuer: {{ c.issuer }}</span>
            <span>Valid: {{ c.notBefore }} → {{ c.notAfter }}</span>
            <span>Logged: {{ c.logged }}</span>
          </div>
        </div>
      </c-card>
    </template>
    <c-card v-else-if="!loading && domain && !error" mt-4>
      <div class="muted">
        Run a search to query crt.sh.
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.muted { color: #6f9f9b; }
.acts { display: flex; gap: 10px; margin-bottom: 10px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 300px; overflow: auto; }
.cert { padding: 8px 0; border-bottom: 1px solid #082b2b; }
.cn { color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
.cmeta { display: flex; gap: 16px; flex-wrap: wrap; color: #6f9f9b; font-size: 12px; margin-top: 3px; }
</style>
