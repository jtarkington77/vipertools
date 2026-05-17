<script setup lang="ts">
import { computed, ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const host = ref('');
const loading = ref(false);
const error = ref('');
const result = ref<any>(null);

const hops = computed<any[]>(() => {
  const r = result.value;
  if (!r) {
    return [];
  }
  return r.hops ?? r.trace ?? (Array.isArray(r) ? r : []);
});

async function run() {
  error.value = '';
  result.value = null;
  const h = host.value.trim();
  if (!h) {
    error.value = 'Enter a hostname or IP address.';
    return;
  }
  loading.value = true;
  try {
    result.value = await networkApi('/traceroute', { host: h });
  }
  catch (e: any) {
    error.value = e?.message ?? 'Traceroute failed.';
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
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Tracing…' : 'Trace' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" title="Error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="hops.length" mt-4 title="Path">
      <div v-for="(hop, i) in hops" :key="i" class="hop">
        <span class="n">{{ i + 1 }}</span>
        <span class="line" />
        <span class="ip mono">{{ hop.ip ?? hop.address ?? hop.host ?? '*' }}</span>
        <span class="hn">{{ hop.hostname ?? hop.name ?? '' }}</span>
        <span class="ms mono">{{ hop.rtt ?? hop.latency ?? hop.ms ?? '' }}</span>
      </div>
    </c-card>
    <c-card v-else-if="result" mt-4 title="Raw result">
      <pre class="out">{{ JSON.stringify(result, null, 2) }}</pre>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.hop { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.n { width: 28px; height: 28px; border-radius: 50%; background: #00d4c8; color: #041a1a; display: flex; align-items: center; justify-content: center; font-weight: 700; font-family: 'Courier New', monospace; }
.line { width: 14px; height: 2px; background: #0a3a3a; }
.ip { color: #00d4c8; min-width: 130px; }
.hn { color: #6f9f9b; flex: 1; }
.ms { color: #e0f0f0; }
.mono { font-family: 'Courier New', monospace; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; overflow: auto; }
</style>
