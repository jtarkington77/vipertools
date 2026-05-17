<script setup lang="ts">
import { ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const host = ref('');
const count = ref('4');
const loading = ref(false);
const error = ref('');
const result = ref<any>(null);

async function run() {
  error.value = '';
  result.value = null;
  const h = host.value.trim();
  if (!h) {
    error.value = 'Enter a hostname or IP address.';
    return;
  }
  const c = Math.min(10, Math.max(1, Number(count.value) || 4));
  loading.value = true;
  try {
    result.value = await networkApi('/ping', { host: h, count: c });
  }
  catch (e: any) {
    error.value = e?.message ?? 'Ping failed.';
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
        <c-input-text v-model:value="host" label="Host / IP" placeholder="example.com or 1.1.1.1" class="grow" @keyup.enter="run" />
        <c-input-text v-model:value="count" label="Count (1-10)" type="text" class="w-c" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Pinging…' : 'Ping' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" title="Error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="result" mt-4 title="Result">
      <pre class="out">{{ JSON.stringify(result, null, 2) }}</pre>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
.grow { flex: 1 1 240px; }
.w-c { width: 130px; flex: none; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; overflow: auto; }
</style>
