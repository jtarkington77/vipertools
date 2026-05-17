<script setup lang="ts">
import { ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('example.com\ngithub.com');
const loading = ref(false);
const error = ref('');
const rows = ref<{ q: string; registrar: string; created: string; expires: string; ns: string; err?: string }[]>([]);

function pick(parsed: any, raw: string, keys: string[]): string {
  for (const k of keys) {
    if (parsed && parsed[k]) {
      return Array.isArray(parsed[k]) ? parsed[k].join(', ') : String(parsed[k]);
    }
  }
  for (const k of keys) {
    const m = raw?.match(new RegExp(`${k}\\s*:\\s*(.+)`, 'i'));
    if (m) {
      return m[1].trim();
    }
  }
  return '—';
}

async function run() {
  error.value = '';
  rows.value = [];
  const items = [...new Set(input.value.split(/[\s,]+/).map(s => s.trim()).filter(Boolean))];
  if (items.length === 0) {
    error.value = 'Enter at least one domain or IP.';
    return;
  }
  if (items.length > 20) {
    error.value = 'Maximum 20 entries per batch.';
    return;
  }
  loading.value = true;
  try {
    for (const q of items) {
      try {
        const r: any = await networkApi('/whois', { domain: q });
        const p = r.parsed ?? {};
        const raw = r.raw ?? '';
        rows.value.push({
          q,
          registrar: pick(p, raw, ['registrar', 'Registrar', 'org', 'OrgName']),
          created: pick(p, raw, ['creation_date', 'created', 'Creation Date', 'RegDate']),
          expires: pick(p, raw, ['expiration_date', 'expires', 'Registry Expiry Date']),
          ns: pick(p, raw, ['name_servers', 'nameservers', 'Name Server']),
        });
      }
      catch (e: any) {
        rows.value.push({ q, registrar: '—', created: '—', expires: '—', ns: '—', err: e?.message });
      }
    }
  }
  finally {
    loading.value = false;
  }
}

function csv() {
  const c = ['query,registrar,created,expires,nameservers',
    ...rows.value.map(r => [r.q, r.registrar, r.created, r.expires, r.ns].map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n');
  copy(c, { notificationMessage: 'Results copied as CSV' });
}
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text v-model:value="input" label="Domains / IPs (one per line, max 20)" multiline :rows="5" monospace />
      <div class="actions">
        <c-button :disabled="loading" @click="run">
          {{ loading ? `Looking up ${rows.length}…` : 'Look up' }}
        </c-button>
        <c-button v-if="rows.length" variant="text" @click="csv">
          Copy as CSV
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="rows.length" mt-4 title="Results" class="tablewrap">
      <table class="t">
        <thead>
          <tr><th>Query</th><th>Registrar</th><th>Created</th><th>Expires</th><th>Nameservers</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.q">
            <td class="mono q">
              {{ r.q }}
            </td>
            <td>{{ r.err ? '—' : r.registrar }}</td>
            <td class="mono">
              {{ r.created }}
            </td>
            <td class="mono">
              {{ r.expires }}
            </td>
            <td class="ns">
              {{ r.ns }}
            </td>
          </tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1000px; margin: 0 auto; width: 100%; }
.actions { margin-top: 12px; display: flex; gap: 10px; }
.tablewrap { overflow-x: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 13px; }
.t th { text-align: left; padding: 8px; color: #00d4c8; border-bottom: 1px solid #0a3a3a; white-space: nowrap; }
.t td { padding: 7px 8px; border-bottom: 1px solid #082b2b; vertical-align: top; }
.mono { font-family: 'Courier New', monospace; }
.q { color: #00d4c8; }
.ns { color: #6f9f9b; word-break: break-all; max-width: 280px; }
</style>
