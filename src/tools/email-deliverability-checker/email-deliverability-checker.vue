<script setup lang="ts">
import { ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const domain = ref('');
const loading = ref(false);
const error = ref('');

interface Check { name: string; status: 'pass' | 'fail' | 'missing'; detail: string; advice: string }
const results = ref<Check[]>([]);

const selectors = ['google', 'default', 'mail', 'dkim'];

async function txt(name: string): Promise<string[]> {
  try {
    const r: any = await networkApi('/dns-query', { domain: name, record_type: 'TXT' });
    const ans: string[] = r?.answers ?? [];
    return ans.map(a => String(a).replace(/^"|"$/g, ''));
  }
  catch {
    return [];
  }
}

async function run() {
  error.value = '';
  results.value = [];
  const d = domain.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!d || !d.includes('.')) {
    error.value = 'Enter a valid domain (e.g. example.com).';
    return;
  }
  loading.value = true;
  try {
    const out: Check[] = [];

    const spf = (await txt(d)).filter(t => t.toLowerCase().startsWith('v=spf1'));
    out.push(spf.length
      ? { name: 'SPF', status: spf.some(s => /[~-]all/.test(s)) ? 'pass' : 'fail', detail: spf[0], advice: spf.some(s => /[~-]all/.test(s)) ? 'SPF present with an all qualifier.' : 'SPF found but has no ~all/-all — add a fail/softfail catch-all.' }
      : { name: 'SPF', status: 'missing', detail: 'No v=spf1 TXT record found.', advice: 'Publish an SPF TXT record listing authorized senders.' });

    const dmarc = (await txt(`_dmarc.${d}`)).filter(t => t.toLowerCase().startsWith('v=dmarc1'));
    const policy = dmarc[0]?.match(/p=(\w+)/)?.[1];
    out.push(dmarc.length
      ? { name: 'DMARC', status: policy && policy !== 'none' ? 'pass' : 'fail', detail: dmarc[0], advice: policy && policy !== 'none' ? `Policy p=${policy}.` : 'DMARC present but p=none — move to quarantine/reject once monitored.' }
      : { name: 'DMARC', status: 'missing', detail: 'No _dmarc TXT record found.', advice: 'Publish a DMARC record at _dmarc.' + d + '.' });

    let dkimFound = '';
    for (const sel of selectors) {
      const rec = (await txt(`${sel}._domainkey.${d}`)).filter(t => /v=DKIM1|p=/i.test(t));
      if (rec.length) {
        dkimFound = `${sel}: ${rec[0].slice(0, 80)}…`;
        break;
      }
    }
    out.push(dkimFound
      ? { name: 'DKIM', status: 'pass', detail: dkimFound, advice: 'A DKIM key was found for a common selector.' }
      : { name: 'DKIM', status: 'missing', detail: `No DKIM key for common selectors (${selectors.join(', ')}).`, advice: 'DKIM may use a custom selector — verify with your mail provider.' });

    results.value = out;
  }
  catch (e: any) {
    error.value = e?.message ?? 'Lookup failed.';
  }
  finally {
    loading.value = false;
  }
}
const color = (s: string) => (s === 'pass' ? '#1fbf75' : s === 'fail' ? '#f5a623' : '#ff5c7c');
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
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <div v-if="loading" class="muted">
      Querying SPF, DKIM and DMARC via /api/network…
    </div>

    <c-card v-for="r in results" :key="r.name" mt-3 :style="{ borderColor: color(r.status) }" class="res">
      <div class="head">
        <span class="name">{{ r.name }}</span>
        <span class="tag" :style="{ background: color(r.status) }">{{ r.status.toUpperCase() }}</span>
      </div>
      <div class="detail mono">
        {{ r.detail }}
      </div>
      <div class="advice">
        {{ r.advice }}
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.muted { color: #6f9f9b; margin-top: 16px; }
.res { border-width: 2px !important; }
.head { display: flex; align-items: center; justify-content: space-between; }
.name { font-family: 'Courier New', monospace; font-size: 18px; color: #00d4c8; }
.tag { color: #041a1a; font-weight: 700; padding: 3px 12px; border-radius: 4px; font-size: 12px; }
.detail { margin-top: 10px; word-break: break-all; color: #e0f0f0; font-size: 13px; }
.mono { font-family: 'Courier New', monospace; }
.advice { margin-top: 8px; color: #6f9f9b; font-size: 13px; }
</style>
