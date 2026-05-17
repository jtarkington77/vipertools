<script setup lang="ts">
import { computed, ref } from 'vue';
import { type CidrInfo, cidrToInfo } from '@/utils/ip-network';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('192.168.1.0/24');
const error = ref('');

const info = computed<CidrInfo | null>(() => {
  error.value = '';
  const v = input.value.trim();
  if (!v) {
    return null;
  }
  try {
    return cidrToInfo(v);
  }
  catch (e: any) {
    error.value = e?.message ?? 'Invalid CIDR notation.';
    return null;
  }
});

const rows = computed(() => {
  if (!info.value) {
    return [];
  }
  const i = info.value;
  return [
    { label: 'Network address', value: i.networkAddress },
    { label: 'First usable host', value: i.firstHost },
    { label: 'Last usable host', value: i.lastHost },
    { label: 'Broadcast address', value: i.broadcast },
    { label: 'Total addresses', value: i.totalHosts },
    { label: 'Usable hosts', value: i.usableHosts },
    { label: 'Prefix length', value: `/${i.prefix}` },
    { label: 'IP version', value: `IPv${i.version}` },
  ];
});
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text
        v-model:value="input"
        label="CIDR notation"
        placeholder="e.g. 192.168.1.0/24 or 2001:db8::/48"
        clearable
      />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <div v-if="info" class="grid">
      <c-card v-for="row in rows" :key="row.label" class="cell">
        <div class="cell-label">
          {{ row.label }}
        </div>
        <div class="cell-value">
          <span class="mono">{{ row.value }}</span>
          <c-button size="small" variant="text" circle title="Copy" @click="copy(String(row.value), { notificationMessage: `${row.label} copied` })">
            <icon-mdi-content-copy />
          </c-button>
        </div>
      </c-card>
    </div>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.grid {
  margin-top: 20px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 14px;
}
.cell-label { font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #6f9f9b; }
.cell-value { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; font-size: 16px; word-break: break-all; }
</style>
