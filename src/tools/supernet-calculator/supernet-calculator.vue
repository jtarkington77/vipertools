<script setup lang="ts">
import { computed, ref } from 'vue';
import { type SupernetResult, smallestSupernet } from '@/utils/ip-network';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('192.168.1.0/24\n192.168.2.0/24\n192.168.3.0/24');
const error = ref('');

const result = computed<SupernetResult | null>(() => {
  error.value = '';
  const cidrs = input.value.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
  if (cidrs.length === 0) {
    return null;
  }
  try {
    return smallestSupernet(cidrs);
  }
  catch (e: any) {
    error.value = e?.message ?? 'Invalid input. Enter one CIDR per line.';
    return null;
  }
});
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text
        v-model:value="input"
        label="Subnets / CIDRs (one per line)"
        placeholder="192.168.1.0/24"
        multiline
        :rows="6"
        monospace
      />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="result" mt-4 title="Smallest containing supernet">
      <div class="big">
        <span class="mono">{{ result.supernet }}</span>
        <c-button size="small" @click="copy(result.supernet, { notificationMessage: 'Supernet copied' })">
          Copy
        </c-button>
      </div>
      <table class="kv">
        <tbody>
          <tr><td>Range</td><td class="mono">{{ result.rangeStart }} – {{ result.rangeEnd }}</td></tr>
          <tr><td>Supernet size</td><td class="mono">{{ Number(result.supernetSize).toLocaleString() }}</td></tr>
          <tr><td>Addresses used by inputs</td><td class="mono">{{ Number(result.inputsSize).toLocaleString() }}</td></tr>
          <tr><td>Wasted space</td><td class="mono warn">{{ Number(result.wasted).toLocaleString() }} ({{ result.wastedPercent }}%)</td></tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.big { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; font-size: 18px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 8px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 45%; }
.warn { color: #f5a623; }
</style>
