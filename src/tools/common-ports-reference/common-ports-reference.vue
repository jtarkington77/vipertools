<script setup lang="ts">
import { computed, ref } from 'vue';
import { ATTACK_PORTS, PORTS } from './common-ports.data';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const q = ref('');
const proto = ref<'all' | 'TCP' | 'UDP'>('all');
const protoOptions = [
  { label: 'All protocols', value: 'all' },
  { label: 'TCP', value: 'TCP' },
  { label: 'UDP', value: 'UDP' },
];

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase();
  return PORTS.filter((p) => {
    if (proto.value !== 'all' && !p.proto.includes(proto.value)) {
      return false;
    }
    if (!term) {
      return true;
    }
    return String(p.port) === term || String(p.port).includes(term)
      || p.service.toLowerCase().includes(term) || p.desc.toLowerCase().includes(term);
  });
});
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="bar">
        <c-input-text v-model:value="q" placeholder="Search by port number or service…" class="grow" />
        <c-select v-model:value="proto" :options="protoOptions" class="w-p" />
      </div>
      <div class="count">
        {{ filtered.length }} ports — <span class="atk-key">highlighted</span> = common attack surface
      </div>
    </c-card>

    <c-card mt-3 class="tablewrap">
      <table class="ports">
        <thead>
          <tr><th>Port</th><th>Proto</th><th>Service</th><th>Description</th><th /></tr>
        </thead>
        <tbody>
          <tr v-for="p in filtered" :key="`${p.port}-${p.proto}`" :class="{ atk: ATTACK_PORTS.has(p.port) }">
            <td class="mono num">
              {{ p.port }}
            </td>
            <td class="mono">
              {{ p.proto }}
            </td>
            <td class="svc">
              {{ p.service }}
            </td>
            <td>{{ p.desc }}</td>
            <td>
              <c-button size="small" variant="text" circle title="Copy port" @click="copy(String(p.port), { notificationMessage: `Port ${p.port} copied` })">
                <icon-mdi-content-copy />
              </c-button>
            </td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="5" class="empty">
              No ports match "{{ q }}".
            </td>
          </tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 980px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; }
.grow { flex: 1; }
.w-p { width: 170px; flex: none; }
.count { margin-top: 10px; color: #6f9f9b; font-size: 13px; }
.atk-key { color: #ff5c7c; }
.tablewrap { overflow-x: auto; }
.ports { width: 100%; border-collapse: collapse; }
.ports th { text-align: left; padding: 8px; color: #00d4c8; border-bottom: 1px solid #0a3a3a; font-family: 'Courier New', monospace; }
.ports td { padding: 7px 8px; border-bottom: 1px solid #082b2b; }
.mono { font-family: 'Courier New', monospace; }
.num { color: #00d4c8; }
.svc { color: #e0f0f0; font-weight: 600; }
.atk td.num, .atk td.svc { color: #ff5c7c; }
.atk { background: rgba(255, 92, 124, 0.07); }
.empty { text-align: center; color: #6f9f9b; padding: 24px; }
</style>
