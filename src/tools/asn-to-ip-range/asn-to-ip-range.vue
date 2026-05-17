<script setup lang="ts">
import { ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const asn = ref('');
const loading = ref(false);
const error = ref('');
const prefixes = ref<string[]>([]);

async function run() {
  error.value = '';
  prefixes.value = [];
  const q = asn.value.trim().replace(/^as/i, '');
  if (!/^\d+$/.test(q)) {
    error.value = 'Enter a numeric ASN (e.g. 15169 or AS15169).';
    return;
  }
  loading.value = true;
  try {
    const r = await (await fetch(`https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS${q}`)).json();
    const list: string[] = (r?.data?.prefixes ?? []).map((p: any) => p.prefix).filter(Boolean);
    if (list.length === 0) {
      error.value = `No announced prefixes found for AS${q}.`;
    }
    prefixes.value = list;
  }
  catch (e: any) {
    error.value = `RIPEstat request failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-card>
      <p class="hint">
        Powered by <c-link href="https://stat.ripe.net/" target="_blank">
          RIPEstat
        </c-link> — no API key required.
      </p>
      <div class="row">
        <c-input-text v-model:value="asn" label="ASN" placeholder="AS15169" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Loading…' : 'List prefixes' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="prefixes.length" mt-4 :title="`${prefixes.length} announced prefixes`">
      <c-button mb-3 @click="copy(prefixes.join('\n'), { notificationMessage: 'Prefixes copied' })">
        Copy all
      </c-button>
      <div class="list">
        <code v-for="p in prefixes" :key="p">{{ p }}</code>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.hint { color: #6f9f9b; font-size: 13px; margin: 0 0 12px; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; }
.list code { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 6px 10px; color: #00d4c8; font-family: 'Courier New', monospace; }
</style>
