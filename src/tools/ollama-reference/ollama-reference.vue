<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

interface OModel { name: string; variants: string; params: string; ctx: string; use: string; ram: number; tag?: string }
const MODELS: OModel[] = [
  { name: 'llama3.2', variants: '1b, 3b', params: '1–3B', ctx: '128k', use: 'general', ram: 8 },
  { name: 'llama3.1', variants: '8b, 70b, 405b', params: '8–405B', ctx: '128k', use: 'general', ram: 16 },
  { name: 'mistral', variants: '7b', params: '7B', ctx: '32k', use: 'general', ram: 8 },
  { name: 'mixtral', variants: '8x7b, 8x22b', params: '47–141B MoE', ctx: '32k', use: 'general', ram: 48 },
  { name: 'codellama', variants: '7b, 13b, 34b, 70b', params: '7–70B', ctx: '16k', use: 'coding', ram: 16 },
  { name: 'deepseek-r1', variants: '1.5b, 7b, 8b, 14b, 32b, 70b, 671b', params: '1.5–671B', ctx: '128k', use: 'general', ram: 16 },
  { name: 'deepseek-coder', variants: '1.3b, 6.7b, 33b', params: '1.3–33B', ctx: '16k', use: 'coding', ram: 8 },
  { name: 'phi4', variants: '14b', params: '14B', ctx: '16k', use: 'general', ram: 12 },
  { name: 'gemma2', variants: '2b, 9b, 27b', params: '2–27B', ctx: '8k', use: 'general', ram: 8 },
  { name: 'qwen2.5', variants: '0.5b–72b', params: '0.5–72B', ctx: '128k', use: 'general', ram: 8 },
  { name: 'qwen2.5-coder', variants: '0.5b–32b', params: '0.5–32B', ctx: '128k', use: 'coding', ram: 8 },
  { name: 'llava', variants: '7b, 13b, 34b', params: '7–34B', ctx: '4k', use: 'vision', ram: 12 },
  { name: 'nomic-embed-text', variants: 'latest', params: '137M', ctx: '8k', use: 'embedding', ram: 2 },
  { name: 'mxbai-embed-large', variants: 'latest', params: '335M', ctx: '512', use: 'embedding', ram: 2 },
  { name: 'dolphin-mistral', variants: '7b', params: '7B', ctx: '32k', use: 'general', ram: 8 },
  { name: 'neural-chat', variants: '7b', params: '7B', ctx: '8k', use: 'general', ram: 8 },
  { name: 'starling-lm', variants: '7b', params: '7B', ctx: '8k', use: 'general', ram: 8 },
  { name: 'wizardcoder', variants: '7b, 13b, 33b', params: '7–33B', ctx: '16k', use: 'coding', ram: 8 },
  { name: 'starcoder2', variants: '3b, 7b, 15b', params: '3–15B', ctx: '16k', use: 'coding', ram: 8 },
  { name: 'magicoder', variants: '7b', params: '7B', ctx: '16k', use: 'coding', ram: 8 },
  { name: 'openchat', variants: '7b', params: '7B', ctx: '8k', use: 'general', ram: 8 },
  { name: 'vicuna', variants: '7b, 13b, 33b', params: '7–33B', ctx: '4k', use: 'general', ram: 8 },
  { name: 'orca-mini', variants: '3b, 7b, 13b, 70b', params: '3–70B', ctx: '4k', use: 'small/fast', ram: 4 },
  { name: 'tinyllama', variants: '1.1b', params: '1.1B', ctx: '2k', use: 'small/fast', ram: 2 },
  { name: 'moondream', variants: '1.8b', params: '1.8B', ctx: '2k', use: 'vision', ram: 4 },
  { name: 'bakllava', variants: '7b', params: '7B', ctx: '4k', use: 'vision', ram: 8 },
  { name: 'yi', variants: '6b, 9b, 34b', params: '6–34B', ctx: '200k', use: 'general', ram: 8 },
  { name: 'solar', variants: '10.7b', params: '10.7B', ctx: '4k', use: 'general', ram: 12 },
  { name: 'nous-hermes', variants: '7b, 13b', params: '7–13B', ctx: '4k', use: 'general', ram: 8 },
  { name: 'stablelm2', variants: '1.6b, 12b', params: '1.6–12B', ctx: '4k', use: 'small/fast', ram: 4 },
  { name: 'nexusraven', variants: '13b', params: '13B', ctx: '16k', use: 'coding', ram: 16 },
  { name: 'meditron', variants: '7b, 70b', params: '7–70B', ctx: '4k', use: 'medical', ram: 8 },
];

const search = ref('');
const useFilter = ref('All');
const ramFilter = ref('0');
const uses = ['All', 'general', 'coding', 'embedding', 'vision', 'medical', 'small/fast'];
const ramOpts = [
  { label: 'Any RAM', value: '0' },
  { label: 'Fits in 4 GB', value: '4' },
  { label: 'Fits in 8 GB', value: '8' },
  { label: 'Fits in 16 GB', value: '16' },
  { label: 'Fits in 32 GB', value: '32' },
];

const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  return MODELS.filter((m) => {
    if (q && !m.name.toLowerCase().includes(q) && !m.use.toLowerCase().includes(q)) {
      return false;
    }
    if (useFilter.value !== 'All' && m.use !== useFilter.value) {
      return false;
    }
    if (Number(ramFilter.value) && m.ram > Number(ramFilter.value)) {
      return false;
    }
    return true;
  });
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Verify at ollama.com/library" mb-3>
      Static reference (current as of 2026-05-18). Model availability, variants and sizes change —
      confirm at ollama.com/library. RAM figures are rough minimums for the smallest practical quant.
    </c-alert>

    <c-card>
      <div class="bar">
        <c-input-text v-model:value="search" placeholder="Search model / use case…" class="grow" />
        <c-select v-model:value="useFilter" :options="uses.map(u => ({ label: u, value: u }))" class="w" />
        <c-select v-model:value="ramFilter" :options="ramOpts" class="w" />
        <span class="count">{{ rows.length }} / {{ MODELS.length }}</span>
      </div>
    </c-card>

    <c-card mt-4>
      <div class="tablewrap">
        <table class="t">
          <thead>
            <tr><th>Model</th><th>Variants</th><th>Params</th><th>Context</th><th>Use</th><th>~RAM</th><th>Commands</th></tr>
          </thead>
          <tbody>
            <tr v-for="m in rows" :key="m.name">
              <td class="mono name">
                {{ m.name }}
              </td>
              <td class="mono">
                {{ m.variants }}
              </td>
              <td>{{ m.params }}</td>
              <td class="mono">
                {{ m.ctx }}
              </td>
              <td><span class="pill">{{ m.use }}</span></td>
              <td class="mono">
                {{ m.ram }} GB+
              </td>
              <td class="cmds">
                <c-button size="small" variant="text" @click="copy(`ollama pull ${m.name}`, { notificationMessage: 'pull command copied' })">
                  pull
                </c-button>
                <c-button size="small" variant="text" @click="copy(`ollama run ${m.name}`, { notificationMessage: 'run command copied' })">
                  run
                </c-button>
                <c-link :href="`https://ollama.com/library/${m.name}`" target="_blank">
                  library ↗
                </c-link>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="7" class="muted">
                No models match.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1080px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.bar .grow { flex: 1; min-width: 200px; }
.bar .w { width: 170px; flex: none; }
.count { color: #6f9f9b; font-size: 13px; font-family: 'Courier New', monospace; }
.tablewrap { overflow-x: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 13px; }
.t th { text-align: left; color: #00d4c8; padding: 8px 10px; border-bottom: 1px solid #0a3a3a; white-space: nowrap; }
.t td { padding: 7px 10px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: middle; }
.mono { font-family: 'Courier New', monospace; }
.name { color: #00d4c8; }
.pill { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid #0a3a3a; color: #6f9f9b; }
.cmds { display: flex; gap: 10px; align-items: center; white-space: nowrap; }
.muted { color: #6f9f9b; text-align: center; }
</style>
