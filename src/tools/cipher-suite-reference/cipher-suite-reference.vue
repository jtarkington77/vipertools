<script setup lang="ts">
import { computed, ref } from 'vue';
import { CIPHERS } from './cipher-suites.data';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const q = ref('');
const proto = ref('all');
const rating = ref('all');
const protoOptions = ['all', 'TLS 1.3', 'TLS 1.2', 'TLS 1.0', 'SSL 3.0'].map(v => ({ label: v === 'all' ? 'All protocols' : v, value: v }));
const ratingOptions = [
  { label: 'All ratings', value: 'all' },
  { label: 'Secure', value: 'secure' },
  { label: 'Weak', value: 'weak' },
  { label: 'Broken', value: 'broken' },
];

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase();
  return CIPHERS.filter((c) => {
    if (proto.value !== 'all' && c.proto !== proto.value) {
      return false;
    }
    if (rating.value !== 'all' && c.rating !== rating.value) {
      return false;
    }
    return !term || c.name.toLowerCase().includes(term);
  });
});
const color = (r: string) => (r === 'secure' ? '#1fbf75' : r === 'weak' ? '#f5a623' : '#ff5c7c');
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="bar">
        <c-input-text v-model:value="q" placeholder="Search cipher name…" class="grow" />
        <c-select v-model:value="proto" :options="protoOptions" class="w" />
        <c-select v-model:value="rating" :options="ratingOptions" class="w" />
      </div>
      <div class="count">
        {{ filtered.length }} cipher suites
      </div>
    </c-card>

    <c-card mt-3 class="tablewrap">
      <table class="t">
        <thead>
          <tr><th>Cipher</th><th>Protocol</th><th>Kx</th><th>Auth</th><th>Encryption</th><th>MAC</th><th>Rating</th><th /></tr>
        </thead>
        <tbody>
          <tr v-for="c in filtered" :key="c.name">
            <td class="mono name">
              {{ c.name }}
            </td>
            <td class="mono">
              {{ c.proto }}
            </td>
            <td>{{ c.kx }}</td>
            <td>{{ c.au }}</td>
            <td>{{ c.enc }}</td>
            <td>{{ c.mac }}</td>
            <td><span class="tag" :style="{ background: color(c.rating) }">{{ c.rating }}</span></td>
            <td>
              <c-button size="small" variant="text" circle title="Copy" @click="copy(c.name, { notificationMessage: 'Cipher copied' })">
                <icon-mdi-content-copy />
              </c-button>
            </td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="8" class="empty">
              No cipher suites match the filters.
            </td>
          </tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1040px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; }
.grow { flex: 1 1 220px; }
.w { width: 160px; flex: none; }
.count { margin-top: 10px; color: #6f9f9b; font-size: 13px; }
.tablewrap { overflow-x: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 13px; }
.t th { text-align: left; padding: 8px; color: #00d4c8; border-bottom: 1px solid #0a3a3a; white-space: nowrap; }
.t td { padding: 7px 8px; border-bottom: 1px solid #082b2b; }
.mono { font-family: 'Courier New', monospace; }
.name { color: #00d4c8; }
.tag { color: #041a1a; font-weight: 700; padding: 2px 10px; border-radius: 4px; font-size: 11px; text-transform: uppercase; }
.empty { text-align: center; color: #6f9f9b; padding: 24px; }
</style>
