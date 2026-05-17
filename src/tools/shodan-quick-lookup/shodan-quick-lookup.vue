<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';

const apiKey = useStorage('vipertools-shodan-key', '');
const showSettings = ref(false);
const ip = ref('');
const loading = ref(false);
const error = ref('');
const data = ref<any>(null);

const hasKey = computed(() => apiKey.value.trim().length > 0);

async function run() {
  error.value = '';
  data.value = null;
  const v = ip.value.trim();
  if (!hasKey.value) {
    showSettings.value = true;
    error.value = 'Add your Shodan API key first.';
    return;
  }
  if (!v) {
    error.value = 'Enter an IP address.';
    return;
  }
  loading.value = true;
  try {
    const res = await fetch(`https://api.shodan.io/shodan/host/${encodeURIComponent(v)}?key=${encodeURIComponent(apiKey.value.trim())}`);
    if (!res.ok) {
      throw new Error(res.status === 404 ? 'No Shodan data for this IP.' : `Shodan error ${res.status} ${res.statusText}`);
    }
    data.value = await res.json();
  }
  catch (e: any) {
    error.value = `${e?.message ?? 'Request failed'}.`;
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-card class="settings">
      <div class="shead" @click="showSettings = !showSettings">
        <icon-mdi-cog /> <span>API key settings</span>
        <span class="state">{{ hasKey ? 'configured' : 'not set' }}</span>
      </div>
      <div v-if="showSettings || !hasKey" class="sbody">
        <c-input-text v-model:value="apiKey" label="Shodan API key" type="password" placeholder="Stored only in your browser localStorage" />
        <p class="hint">
          Free key: <c-link href="https://account.shodan.io/" target="_blank">
            account.shodan.io
          </c-link>. Stored at <code>vipertools-shodan-key</code>; never sent to any ViperTools backend.
        </p>
      </div>
    </c-card>

    <c-card mt-3>
      <div class="row">
        <c-input-text v-model:value="ip" label="IP address" placeholder="8.8.8.8" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Querying…' : 'Look up' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="data" mt-4 title="Shodan result">
      <table class="kv">
        <tbody>
          <tr><td>IP</td><td class="mono">{{ data.ip_str }}</td></tr>
          <tr><td>Organization</td><td>{{ data.org || '—' }}</td></tr>
          <tr><td>ISP</td><td>{{ data.isp || '—' }}</td></tr>
          <tr><td>Country</td><td>{{ data.country_name || '—' }}</td></tr>
          <tr><td>Hostnames</td><td class="mono">{{ (data.hostnames || []).join(', ') || '—' }}</td></tr>
          <tr><td>Open ports</td><td class="mono ports">{{ (data.ports || []).join(', ') || '—' }}</td></tr>
          <tr><td>Vulnerabilities</td><td class="mono vuln">{{ (data.vulns || []).join(', ') || 'none reported' }}</td></tr>
        </tbody>
      </table>
      <c-link mt-3 :href="`https://www.shodan.io/host/${data.ip_str}`" target="_blank">
        Open full result on Shodan →
      </c-link>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 740px; margin: 0 auto; width: 100%; }
.shead { display: flex; align-items: center; gap: 8px; cursor: pointer; color: #00d4c8; font-family: 'Courier New', monospace; }
.shead .state { margin-left: auto; color: #6f9f9b; font-size: 12px; }
.sbody { margin-top: 12px; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 6px; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #6f9f9b; width: 35%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.ports { color: #f5a623; }
.vuln { color: #ff5c7c; word-break: break-all; }
</style>
