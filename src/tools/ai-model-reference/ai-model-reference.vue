<script setup lang="ts">
import { computed, ref } from 'vue';
import { MODELS } from './ai-model-reference.data';

const search = ref('');
const provider = ref('All');
const multimodalOnly = ref(false);
const freeOnly = ref(false);
const minCtx = ref('0');

const providers = computed(() => ['All', ...Array.from(new Set(MODELS.map(m => m.provider)))]);
const ctxOpts = [
  { label: 'Any context', value: '0' },
  { label: '≥ 32k', value: '32000' },
  { label: '≥ 128k', value: '128000' },
  { label: '≥ 200k', value: '200000' },
  { label: '≥ 1M', value: '1000000' },
];

const rows = computed(() => {
  const q = search.value.trim().toLowerCase();
  return MODELS.filter((m) => {
    if (q && !m.name.toLowerCase().includes(q) && !m.provider.toLowerCase().includes(q) && !m.useCases.toLowerCase().includes(q)) {
      return false;
    }
    if (provider.value !== 'All' && m.provider !== provider.value) {
      return false;
    }
    if (multimodalOnly.value && !m.multimodal) {
      return false;
    }
    if (freeOnly.value && m.pricing !== 'free') {
      return false;
    }
    if (Number(minCtx.value) && m.context < Number(minCtx.value)) {
      return false;
    }
    return true;
  });
});

function k(n: number) {
  return n >= 1000000 ? `${n / 1000000}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);
}
function stars(n: number) {
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Verify with provider docs" mb-3>
      Model information changes frequently. Data is approximate and current as of the build date
      (2026-05-18) — always confirm context windows, pricing and availability with the provider.
    </c-alert>

    <c-card>
      <div class="bar">
        <c-input-text v-model:value="search" placeholder="Search model / provider / use case…" class="grow" />
        <c-select v-model:value="provider" :options="providers.map(p => ({ label: p, value: p }))" class="w" />
        <c-select v-model:value="minCtx" :options="ctxOpts" class="w" />
      </div>
      <div class="toggles">
        <n-checkbox v-model:checked="multimodalOnly">
          Multimodal only
        </n-checkbox>
        <n-checkbox v-model:checked="freeOnly">
          Free tier / open weights only
        </n-checkbox>
        <span class="count">{{ rows.length }} / {{ MODELS.length }} models</span>
      </div>
    </c-card>

    <c-card mt-4>
      <div class="tablewrap">
        <table class="t">
          <thead>
            <tr>
              <th>Model</th><th>Provider</th><th>Context</th><th>Max out</th><th>Cutoff</th>
              <th>Pricing</th><th>MM</th><th>Code</th><th>Reason</th><th>Strengths</th><th>Best for</th><th>API</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in rows" :key="m.name">
              <td class="mono name">
                {{ m.name }}
              </td>
              <td>{{ m.provider }}</td>
              <td class="mono">
                {{ k(m.context) }}
              </td>
              <td class="mono">
                {{ k(m.maxOutput) }}
              </td>
              <td>{{ m.cutoff }}</td>
              <td><span class="pill" :class="m.pricing">{{ m.pricing }}</span></td>
              <td>{{ m.multimodal ? '✓' : '—' }}</td>
              <td class="stars">
                {{ stars(m.code) }}
              </td>
              <td class="stars">
                {{ stars(m.reasoning) }}
              </td>
              <td class="sm">
                {{ m.strengths }}
              </td>
              <td class="sm">
                {{ m.useCases }}
              </td>
              <td class="sm">
                {{ m.api }}
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="12" class="muted">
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
.tool { max-width: 1200px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; }
.bar .grow { flex: 1; min-width: 220px; }
.bar .w { width: 180px; flex: none; }
.toggles { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
.count { color: #6f9f9b; font-size: 13px; font-family: 'Courier New', monospace; margin-left: auto; }
.tablewrap { overflow-x: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 13px; }
.t th { text-align: left; color: #00d4c8; padding: 8px 10px; border-bottom: 1px solid #0a3a3a; white-space: nowrap; }
.t td { padding: 7px 10px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: top; }
.mono { font-family: 'Courier New', monospace; }
.name { color: #00d4c8; white-space: nowrap; }
.sm { color: #6f9f9b; font-size: 12px; min-width: 130px; }
.stars { color: #00d4c8; letter-spacing: 1px; white-space: nowrap; }
.muted { color: #6f9f9b; text-align: center; }
.pill { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid; text-transform: uppercase; }
.pill.free { color: #1fbf75; border-color: #1fbf75; }
.pill.paid { color: #00d4c8; border-color: #00d4c8; }
.pill.enterprise { color: #f5a623; border-color: #f5a623; }
</style>
