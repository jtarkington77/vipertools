<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const cidr = ref('172.20.0.0/24');
const count = ref('4');
const driver = ref<'bridge' | 'overlay'>('bridge');
const netName = ref('app_net');
const driverOpts = [{ label: 'bridge', value: 'bridge' }, { label: 'overlay', value: 'overlay' }];

const error = ref('');

function ipToInt(ip: string): number {
  const p = ip.split('.').map(Number);
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}
function intToIp(n: number): string {
  return [(n >>> 24) & 0xFF, (n >>> 16) & 0xFF, (n >>> 8) & 0xFF, n & 0xFF].join('.');
}

const result = computed(() => {
  error.value = '';
  const m = cidr.value.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
  if (!m) {
    error.value = 'Enter a valid CIDR, e.g. 172.20.0.0/24';
    return null;
  }
  const prefix = Number(m[2]);
  if (prefix < 8 || prefix > 30) {
    error.value = 'Prefix must be between /8 and /30';
    return null;
  }
  const base = ipToInt(m[1]) & (prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0);
  const size = 2 ** (32 - prefix);
  const network = base >>> 0;
  const broadcast = (base + size - 1) >>> 0;
  const gateway = (base + 1) >>> 0;
  const usable = size - 3; // network, gateway, broadcast
  const n = Math.max(1, Math.min(Number(count.value) || 1, 4090));
  if (n > usable) {
    error.value = `Only ${usable} usable host IPs in /${prefix}; reduce services or widen the subnet.`;
  }
  const services = Array.from({ length: Math.min(n, usable) }, (_, i) => ({
    name: `service-${i + 1}`,
    ip: intToIp((gateway + 1 + i) >>> 0),
  }));
  return {
    network: `${intToIp(network)}/${prefix}`,
    gateway: intToIp(gateway),
    broadcast: intToIp(broadcast),
    usable,
    services,
  };
});

const composeConfig = computed(() => {
  const r = result.value;
  if (!r) {
    return '';
  }
  const svc = r.services.map(s =>
    `  ${s.name}:\n    image: your-image\n    networks:\n      ${netName.value}:\n        ipv4_address: ${s.ip}`).join('\n');
  return `services:\n${svc}\n\nnetworks:\n  ${netName.value}:\n    driver: ${driver.value}\n    ipam:\n      config:\n        - subnet: ${r.network}\n          gateway: ${r.gateway}\n`;
});
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="grid">
        <c-input-text v-model:value="cidr" label="Subnet CIDR" placeholder="172.20.0.0/24" />
        <c-input-text v-model:value="count" label="Number of services" placeholder="4" />
        <c-select v-model:value="driver" :options="driverOpts" label="Network driver" />
        <c-input-text v-model:value="netName" label="Network name" placeholder="app_net" />
      </div>
      <c-alert v-if="error" type="warning" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Network layout">
        <div class="meta">
          Network: <span class="t">{{ result.network }}</span> · Gateway: <span class="t">{{ result.gateway }}</span> ·
          Broadcast: <span class="t">{{ result.broadcast }}</span> · Usable IPs: <span class="t">{{ result.usable }}</span>
        </div>
        <div class="map">
          <div v-for="s in result.services" :key="s.name" class="node">
            <div class="nip">
              {{ s.ip }}
            </div>
            <div class="nname">
              {{ s.name }}
            </div>
          </div>
        </div>
      </c-card>

      <c-card mt-4 title="docker-compose network config">
        <pre class="out">{{ composeConfig }}</pre>
        <c-button size="small" mt-2 @click="copy(composeConfig, { notificationMessage: 'Compose config copied' })">
          Copy
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.meta { color: #6f9f9b; font-size: 13px; }
.meta .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.map { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.node { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; padding: 10px 14px; text-align: center; min-width: 130px; }
.node .nip { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; }
.node .nname { color: #6f9f9b; font-size: 12px; margin-top: 4px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
