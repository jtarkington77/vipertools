<script setup lang="ts">
import { computed, ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const host = ref('');
const port = ref('443');
const loading = ref(false);
const error = ref('');
const raw = ref<any>(null);

function field(obj: any, keys: string[]): any {
  for (const k of keys) {
    if (obj && obj[k] != null) {
      return obj[k];
    }
  }
  return undefined;
}

const info = computed(() => {
  if (!raw.value) {
    return null;
  }
  const r = raw.value;
  const notAfter = field(r, ['not_after', 'notAfter', 'valid_to', 'expires', 'expiry']);
  const issuer = field(r, ['issuer', 'issuer_cn', 'ca']);
  const subject = field(r, ['subject', 'subject_cn', 'common_name', 'cn']);
  const sans = field(r, ['san', 'sans', 'subject_alt_names', 'alt_names']);
  const exp = notAfter ? new Date(notAfter) : null;
  const days = exp ? Math.floor((exp.getTime() - Date.now()) / 86400000) : null;
  return { notAfter, issuer, subject, sans: Array.isArray(sans) ? sans.join(', ') : sans, days, exp };
});

const color = computed(() => {
  const d = info.value?.days;
  if (d == null) {
    return '#6f9f9b';
  }
  return d < 10 ? '#ff5c7c' : d <= 30 ? '#f5a623' : '#1fbf75';
});

async function run() {
  error.value = '';
  raw.value = null;
  const h = host.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!h) {
    error.value = 'Enter a domain name.';
    return;
  }
  loading.value = true;
  try {
    raw.value = await networkApi('/check-certificate', { host: h, port: Number(port.value) || 443 });
  }
  catch (e: any) {
    error.value = e?.message ?? 'Certificate check failed.';
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="row">
        <c-input-text v-model:value="host" label="Domain" placeholder="example.com" class="grow" @keyup.enter="run" />
        <c-input-text v-model:value="port" label="Port" type="text" class="w" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Checking…' : 'Check' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="info" mt-4 :style="{ borderColor: color }" class="res">
      <div class="days" :style="{ color }">
        <template v-if="info.days != null">
          {{ info.days < 0 ? `Expired ${-info.days} days ago` : `${info.days} days remaining` }}
        </template>
        <template v-else>
          Certificate retrieved
        </template>
      </div>
      <table class="kv">
        <tbody>
          <tr><td>Expires</td><td class="mono">{{ info.notAfter || '—' }}</td></tr>
          <tr><td>Issuer</td><td>{{ info.issuer || '—' }}</td></tr>
          <tr><td>Subject</td><td class="mono">{{ info.subject || '—' }}</td></tr>
          <tr><td>Domain coverage (SAN)</td><td class="mono san">{{ info.sans || '—' }}</td></tr>
        </tbody>
      </table>
      <details class="rawd">
        <summary>Raw backend response</summary>
        <pre>{{ JSON.stringify(raw, null, 2) }}</pre>
      </details>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.w { width: 110px; flex: none; }
.res { border-width: 2px !important; }
.days { font-family: 'Courier New', monospace; font-size: 22px; font-weight: 700; margin-bottom: 12px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #6f9f9b; width: 35%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.san { word-break: break-all; }
.rawd { margin-top: 12px; color: #6f9f9b; }
.rawd pre { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px; overflow: auto; color: #00d4c8; }
</style>
