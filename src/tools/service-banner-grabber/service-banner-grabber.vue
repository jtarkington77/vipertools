<script setup lang="ts">
import { ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const host = ref('');
const port = ref('22');
const loading = ref(false);
const error = ref('');
const banner = ref('');

const presets = [21, 22, 25, 80, 110, 143, 443, 3306, 5432, 6379].map(p => ({ label: String(p), value: String(p) }));

async function run() {
  error.value = '';
  banner.value = '';
  const h = host.value.trim();
  const p = Number(port.value);
  if (!h) {
    error.value = 'Enter a host/IP.';
    return;
  }
  if (!p || p < 1 || p > 65535) {
    error.value = 'Enter a valid port (1-65535).';
    return;
  }
  loading.value = true;
  try {
    const r: any = await networkApi('/banner', { host: h, port: p });
    banner.value = r.banner ?? r.data ?? JSON.stringify(r, null, 2);
  }
  catch (e: any) {
    error.value = e?.message ?? 'Banner grab failed.';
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
        <c-input-text v-model:value="host" label="Host / IP" placeholder="example.com" class="grow" @keyup.enter="run" />
        <c-input-text v-model:value="port" label="Port" type="text" class="w" />
        <c-select v-model:value="port" :options="presets" class="w" placeholder="Preset" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Grabbing…' : 'Grab' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" title="Error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="banner" mt-4 title="Banner">
      <pre class="out">{{ banner }}</pre>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.w { width: 120px; flex: none; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; overflow: auto; white-space: pre-wrap; word-break: break-all; }
</style>
