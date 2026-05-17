<script setup lang="ts">
import { computed, ref } from 'vue';
import { type IpClassification, classifyIp } from '@/utils/ip-network';

const input = ref('192.168.1.10');
const error = ref('');

const result = computed<IpClassification | null>(() => {
  error.value = '';
  const v = input.value.trim();
  if (!v) {
    return null;
  }
  try {
    return classifyIp(v);
  }
  catch (e: any) {
    error.value = e?.message ?? 'Enter a valid IP address or CIDR.';
    return null;
  }
});

const colorFor = (level: string) =>
  level === 'public' ? '#1fbf75' : level === 'private' || level === 'bogon' ? '#ff5c7c' : '#f5a623';

const legend = [
  { k: 'Public', d: 'Globally routable — reachable from the Internet.' },
  { k: 'Private (RFC1918)', d: '10/8, 172.16/12, 192.168/16 — internal networks, not Internet-routable.' },
  { k: 'Bogon', d: 'Should never appear on the public Internet (reserved/unallocated/documentation).' },
  { k: 'Loopback / Link-local / Multicast', d: 'Special-purpose ranges with restricted scope.' },
];
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text v-model:value="input" label="IP address or CIDR" placeholder="e.g. 8.8.8.8 or 10.0.0.0/8" clearable />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="result" mt-4 class="verdict" :style="{ borderColor: colorFor(result.level) }">
      <div class="badge" :style="{ background: colorFor(result.level) }">
        {{ result.label }}
      </div>
      <div class="meaning">
        {{ result.meaning }}
      </div>
    </c-card>

    <c-card mt-4 title="Classification reference">
      <table class="kv">
        <tbody>
          <tr v-for="l in legend" :key="l.k"><td>{{ l.k }}</td><td>{{ l.d }}</td></tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.verdict { border-width: 2px !important; }
.badge { display: inline-block; padding: 6px 16px; border-radius: 4px; color: #041a1a; font-weight: 700; font-family: 'Courier New', monospace; letter-spacing: 1px; }
.meaning { margin-top: 12px; color: #e0f0f0; line-height: 1.5; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 8px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #00d4c8; width: 38%; font-family: 'Courier New', monospace; }
</style>
