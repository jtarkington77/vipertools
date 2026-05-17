<script setup lang="ts">
import { ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('1.1.1.1\n8.8.8.8\n9.9.9.9');
const loading = ref(false);
const error = ref('');
const rows = ref<{ ip: string; host: string; ok: boolean }[]>([]);

async function run() {
  error.value = '';
  rows.value = [];
  const ips = [...new Set(input.value.split(/[\s,]+/).map(s => s.trim()).filter(Boolean))];
  if (ips.length === 0) {
    error.value = 'Enter at least one IP address.';
    return;
  }
  if (ips.length > 50) {
    error.value = 'Maximum 50 IPs per batch.';
    return;
  }
  loading.value = true;
  try {
    for (const ip of ips) {
      try {
        const r: any = await networkApi('/reverse-dns', { ip });
        rows.value.push({ ip, host: r.ptr ?? r.hostname ?? '(no PTR)', ok: Boolean(r.ptr ?? r.hostname) });
      }
      catch (e: any) {
        rows.value.push({ ip, host: e?.message?.slice(0, 60) ?? 'error', ok: false });
      }
    }
  }
  finally {
    loading.value = false;
  }
}

function csv() {
  const c = ['ip,hostname', ...rows.value.map(r => `${r.ip},${r.host}`)].join('\n');
  copy(c, { notificationMessage: 'Results copied as CSV' });
}
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text v-model:value="input" label="IP addresses (one per line, max 50)" multiline :rows="6" monospace />
      <div class="actions">
        <c-button :disabled="loading" @click="run">
          {{ loading ? `Resolving ${rows.length}…` : 'Resolve' }}
        </c-button>
        <c-button v-if="rows.length" variant="text" @click="csv">
          Copy as CSV
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="rows.length" mt-4 title="Results">
      <table class="t">
        <thead>
          <tr><th>IP</th><th>Hostname (PTR)</th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.ip">
            <td class="mono">
              {{ r.ip }}
            </td>
            <td class="mono" :style="{ color: r.ok ? '#00d4c8' : '#6f9f9b' }">
              {{ r.host }}
            </td>
          </tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.actions { margin-top: 12px; display: flex; gap: 10px; }
.t { width: 100%; border-collapse: collapse; }
.t th { text-align: left; padding: 8px; color: #00d4c8; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 7px 8px; border-bottom: 1px solid #082b2b; }
.mono { font-family: 'Courier New', monospace; }
</style>
