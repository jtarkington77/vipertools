<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const hostRam = ref('16'); // GB
const hostCpu = ref('8'); // cores

interface Svc { name: string; mode: 'percent' | 'absolute'; mem: string; cpu: string }
const services = ref<Svc[]>([
  { name: 'web', mode: 'percent', mem: '25', cpu: '25' },
  { name: 'db', mode: 'percent', mem: '50', cpu: '50' },
]);
const modeOpts = [{ label: '% of host', value: 'percent' }, { label: 'absolute', value: 'absolute' }];

function add() {
  services.value.push({ name: `service-${services.value.length + 1}`, mode: 'percent', mem: '10', cpu: '10' });
}
function remove(i: number) {
  services.value.splice(i, 1);
}

const calc = computed(() => {
  const ramGb = Math.max(0.1, Number(hostRam.value) || 0);
  const cpus = Math.max(0.1, Number(hostCpu.value) || 0);
  const rows = services.value.map((s) => {
    const memGb = s.mode === 'percent' ? (ramGb * (Number(s.mem) || 0)) / 100 : Number(s.mem) || 0;
    const cpuCores = s.mode === 'percent' ? (cpus * (Number(s.cpu) || 0)) / 100 : Number(s.cpu) || 0;
    return { name: s.name, memGb: Math.round(memGb * 100) / 100, cpuCores: Math.round(cpuCores * 100) / 100 };
  });
  const totMem = rows.reduce((a, r) => a + r.memGb, 0);
  const totCpu = rows.reduce((a, r) => a + r.cpuCores, 0);
  return { rows, totMem: Math.round(totMem * 100) / 100, totCpu: Math.round(totCpu * 100) / 100, ramGb, cpus };
});

const overMem = computed(() => calc.value.totMem > calc.value.ramGb);
const overCpu = computed(() => calc.value.totCpu > calc.value.cpus);

const flags = computed(() => calc.value.rows.map((r) => {
  const memM = Math.round(r.memGb * 1024);
  const shares = Math.round(r.cpuCores * 1024);
  return `# ${r.name}\ndocker run --memory=${memM}m --memory-swap=${memM}m --cpus=${r.cpuCores} --cpu-shares=${shares} ...`;
}).join('\n\n'));

const compose = computed(() => {
  const svc = calc.value.rows.map(r =>
    `  ${r.name}:\n    image: your-image\n    deploy:\n      resources:\n        limits:\n          memory: ${Math.round(r.memGb * 1024)}M\n          cpus: '${r.cpuCores}'`).join('\n');
  return `services:\n${svc}\n`;
});
</script>

<template>
  <div class="tool">
    <c-card title="Host resources">
      <div class="grid">
        <c-input-text v-model:value="hostRam" label="Host RAM (GB)" />
        <c-input-text v-model:value="hostCpu" label="Host CPU cores" />
      </div>
    </c-card>

    <c-card v-for="(s, i) in services" :key="i" mt-3 :title="`Service: ${s.name || 'unnamed'}`">
      <div class="grid">
        <c-input-text v-model:value="s.name" label="Name" />
        <c-select v-model:value="s.mode" :options="modeOpts" label="Allocation mode" />
        <c-input-text v-model:value="s.mem" :label="s.mode === 'percent' ? 'Memory (%)' : 'Memory (GB)'" />
        <c-input-text v-model:value="s.cpu" :label="s.mode === 'percent' ? 'CPU (%)' : 'CPU (cores)'" />
      </div>
      <div class="row">
        <c-button size="small" variant="text" :disabled="services.length === 1" @click="remove(i)">
          Remove
        </c-button>
      </div>
    </c-card>

    <c-button mt-3 @click="add">
      + Add service
    </c-button>

    <c-alert v-if="overMem" type="error" mt-4 title="Memory over-allocated">
      Total {{ calc.totMem }} GB exceeds host {{ calc.ramGb }} GB.
    </c-alert>
    <c-alert v-if="overCpu" type="error" mt-3 title="CPU over-allocated">
      Total {{ calc.totCpu }} cores exceeds host {{ calc.cpus }} cores.
    </c-alert>

    <c-card mt-4 title="Allocation">
      <div class="meta">
        Total: <span class="t" :class="{ bad: overMem }">{{ calc.totMem }} GB</span> /
        {{ calc.ramGb }} GB RAM · <span class="t" :class="{ bad: overCpu }">{{ calc.totCpu }}</span> /
        {{ calc.cpus }} cores
      </div>
      <div v-for="r in calc.rows" :key="r.name" class="alrow">
        <span class="an">{{ r.name }}</span>
        <span class="av">{{ r.memGb }} GB · {{ r.cpuCores }} cpu</span>
      </div>
    </c-card>

    <c-card mt-4 title="docker run flags">
      <pre class="out">{{ flags }}</pre>
      <c-button size="small" mt-2 @click="copy(flags, { notificationMessage: 'Flags copied' })">
        Copy flags
      </c-button>
    </c-card>

    <c-card mt-4 title="docker-compose resources">
      <pre class="out">{{ compose }}</pre>
      <c-button size="small" mt-2 @click="copy(compose, { notificationMessage: 'Compose snippet copied' })">
        Copy compose
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.row { display: flex; justify-content: flex-end; margin-top: 10px; }
.meta { color: #6f9f9b; font-size: 13px; margin-bottom: 8px; }
.meta .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.meta .t.bad { color: #ff5c7c; }
.alrow { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #0a2a2a; font-size: 13px; }
.alrow .an { color: #e0f0f0; }
.alrow .av { color: #00d4c8; font-family: 'Courier New', monospace; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
