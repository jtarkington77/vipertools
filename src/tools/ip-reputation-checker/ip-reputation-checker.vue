<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';

const apiKey = useStorage('vipertools-abuseipdb-key', '');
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
    error.value = 'Add your AbuseIPDB API key first.';
    return;
  }
  if (!v) {
    error.value = 'Enter an IP address.';
    return;
  }
  loading.value = true;
  try {
    const res = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(v)}&maxAgeInDays=90`, {
      headers: { Key: apiKey.value.trim(), Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`AbuseIPDB error ${res.status} ${res.statusText}`);
    }
    data.value = (await res.json()).data;
  }
  catch (e: any) {
    error.value = `${e?.message ?? 'Request failed'}. Note: AbuseIPDB may block direct browser (CORS) requests depending on plan.`;
  }
  finally {
    loading.value = false;
  }
}

const riskColor = computed(() => {
  const s = data.value?.abuseConfidenceScore ?? 0;
  return s >= 50 ? '#ff5c7c' : s >= 15 ? '#f5a623' : '#1fbf75';
});
</script>

<template>
  <div class="tool">
    <c-card class="settings">
      <div class="shead" @click="showSettings = !showSettings">
        <icon-mdi-cog /> <span>API key settings</span>
        <span class="state">{{ hasKey ? 'configured' : 'not set' }}</span>
      </div>
      <div v-if="showSettings || !hasKey" class="sbody">
        <c-input-text v-model:value="apiKey" label="AbuseIPDB API key" type="password" placeholder="Stored only in your browser localStorage" />
        <p class="hint">
          Free key: <c-link href="https://www.abuseipdb.com/account/api" target="_blank">
            abuseipdb.com/account/api
          </c-link>. Stored at <code>vipertools-abuseipdb-key</code>; never sent to any ViperTools backend.
        </p>
      </div>
    </c-card>

    <c-card mt-3>
      <div class="row">
        <c-input-text v-model:value="ip" label="IP address" placeholder="1.2.3.4" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Checking…' : 'Check' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="data" mt-4 :style="{ borderColor: riskColor }" class="res">
      <div class="score" :style="{ color: riskColor }">
        {{ data.abuseConfidenceScore }}% abuse confidence
      </div>
      <table class="kv">
        <tbody>
          <tr><td>IP</td><td class="mono">{{ data.ipAddress }}</td></tr>
          <tr><td>Country</td><td>{{ data.countryCode || '—' }}</td></tr>
          <tr><td>ISP</td><td>{{ data.isp || '—' }}</td></tr>
          <tr><td>Usage type</td><td>{{ data.usageType || '—' }}</td></tr>
          <tr><td>Total reports</td><td class="mono">{{ data.totalReports }}</td></tr>
          <tr><td>Last reported</td><td class="mono">{{ data.lastReportedAt || 'never' }}</td></tr>
          <tr><td>Whitelisted</td><td>{{ data.isWhitelisted ? 'yes' : 'no' }}</td></tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.shead { display: flex; align-items: center; gap: 8px; cursor: pointer; color: #00d4c8; font-family: 'Courier New', monospace; }
.shead .state { margin-left: auto; color: #6f9f9b; font-size: 12px; }
.sbody { margin-top: 12px; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 6px; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.res { border-width: 2px !important; }
.score { font-family: 'Courier New', monospace; font-size: 24px; font-weight: 700; margin-bottom: 12px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 40%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
</style>
