<script setup lang="ts">
import { computed } from 'vue';
import { useStorage } from '@vueuse/core';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const CHECKLIST: { cat: string; items: { id: string; text: string }[] }[] = [
  { cat: 'Encryption', items: [
    { id: 'enc1', text: 'Use WPA3-SAE (or WPA2-AES/CCMP at minimum) — never WEP or WPA-TKIP' },
    { id: 'enc2', text: 'Disable WPS (PIN method is brute-forceable)' },
    { id: 'enc3', text: 'Enable Protected Management Frames (802.11w)' },
    { id: 'enc4', text: 'Use a 20+ character random pre-shared key' },
  ] },
  { cat: 'Authentication', items: [
    { id: 'au1', text: 'Use 802.1X / RADIUS (WPA-Enterprise) for business networks' },
    { id: 'au2', text: 'Unique credentials per user where possible' },
    { id: 'au3', text: 'Rotate the pre-shared key periodically and after staff changes' },
  ] },
  { cat: 'Network segmentation', items: [
    { id: 'seg1', text: 'Separate guest SSID isolated from the internal network' },
    { id: 'seg2', text: 'Dedicated IoT VLAN/SSID with no lateral access' },
    { id: 'seg3', text: 'Client isolation enabled on guest/IoT networks' },
    { id: 'seg4', text: 'Firewall rules restrict inter-VLAN traffic' },
  ] },
  { cat: 'Router hardening', items: [
    { id: 'rt1', text: 'Changed default admin username and password' },
    { id: 'rt2', text: 'Admin UI not reachable from WAN / wireless' },
    { id: 'rt3', text: 'Firmware up to date; auto-update enabled if available' },
    { id: 'rt4', text: 'Disabled UPnP unless explicitly required' },
    { id: 'rt5', text: 'Disabled remote management and unused services' },
  ] },
  { cat: 'Monitoring', items: [
    { id: 'mon1', text: 'Review connected clients regularly for rogue devices' },
    { id: 'mon2', text: 'Logging enabled and shipped off-device' },
    { id: 'mon3', text: 'Alerting on new/unknown device association' },
    { id: 'mon4', text: 'Periodic rogue AP / evil-twin scans' },
  ] },
];

const state = useStorage<Record<string, boolean>>('vipertools-wifi-checklist', {});

const total = CHECKLIST.reduce((n, c) => n + c.items.length, 0);
const done = computed(() => Object.values(state.value).filter(Boolean).length);
const pct = computed(() => Math.round((done.value / total) * 100));

function reset() {
  state.value = {};
}
function report() {
  const lines = ['WiFi Security Assessment Report', `Completion: ${done.value}/${total} (${pct.value}%)`, ''];
  for (const c of CHECKLIST) {
    lines.push(`== ${c.cat} ==`);
    for (const it of c.items) {
      lines.push(`[${state.value[it.id] ? 'x' : ' '}] ${it.text}`);
    }
    lines.push('');
  }
  copy(lines.join('\n'), { notificationMessage: 'Report copied to clipboard' });
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="progress">
        <div class="bar"><div class="fill" :style="{ width: `${pct}%` }" /></div>
        <div class="pnum">
          {{ done }}/{{ total }} ({{ pct }}%)
        </div>
      </div>
      <div class="actions">
        <c-button @click="report">
          Export report
        </c-button>
        <c-button variant="text" @click="reset">
          Reset
        </c-button>
      </div>
    </c-card>

    <c-card v-for="c in CHECKLIST" :key="c.cat" mt-3 :title="c.cat">
      <label v-for="it in c.items" :key="it.id" class="item">
        <input v-model="state[it.id]" type="checkbox">
        <span :class="{ checked: state[it.id] }">{{ it.text }}</span>
      </label>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.progress { display: flex; align-items: center; gap: 14px; }
.bar { flex: 1; height: 12px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; overflow: hidden; }
.fill { height: 100%; background: #00d4c8; transition: width 0.3s ease; box-shadow: 0 0 8px rgba(0, 212, 200, 0.6); }
.pnum { font-family: 'Courier New', monospace; color: #00d4c8; white-space: nowrap; }
.actions { margin-top: 14px; display: flex; gap: 10px; }
.item { display: flex; gap: 10px; align-items: flex-start; padding: 7px 0; cursor: pointer; }
.item input { margin-top: 3px; accent-color: #00d4c8; }
.item span { color: #e0f0f0; line-height: 1.4; }
.item span.checked { color: #6f9f9b; text-decoration: line-through; }
</style>
