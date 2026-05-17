<script setup lang="ts">
import { computed, ref } from 'vue';
import { networkApi } from '@/utils/network-utils-api';

const url = ref('');
const loading = ref(false);
const error = ref('');
const note = ref('');
const headers = ref<Record<string, string> | null>(null);
const hsts = ref<any>(null);

const SECURITY_HEADERS = [
  { key: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', why: 'Forces HTTPS, prevents SSL stripping.' },
  { key: 'content-security-policy', label: 'Content-Security-Policy', why: 'Mitigates XSS and data injection.' },
  { key: 'x-frame-options', label: 'X-Frame-Options', why: 'Prevents clickjacking via framing.' },
  { key: 'x-content-type-options', label: 'X-Content-Type-Options', why: 'Stops MIME-type sniffing.' },
  { key: 'referrer-policy', label: 'Referrer-Policy', why: 'Controls referrer leakage.' },
  { key: 'permissions-policy', label: 'Permissions-Policy', why: 'Restricts powerful browser features.' },
];

const assessment = computed(() => {
  if (!headers.value && !hsts.value) {
    return [];
  }
  return SECURITY_HEADERS.map((h) => {
    let present = false;
    let value = '';
    if (headers.value) {
      const found = Object.entries(headers.value).find(([k]) => k.toLowerCase() === h.key);
      if (found) {
        present = true;
        value = found[1];
      }
    }
    if (h.key === 'strict-transport-security' && hsts.value) {
      present = Boolean(hsts.value.hsts ?? hsts.value.enabled ?? hsts.value.ok);
      value = hsts.value.header ?? value;
    }
    return { ...h, present, value };
  });
});

async function run() {
  error.value = '';
  note.value = '';
  headers.value = null;
  hsts.value = null;
  let u = url.value.trim();
  if (!u) {
    error.value = 'Enter a URL.';
    return;
  }
  if (!/^https?:\/\//i.test(u)) {
    u = `https://${u}`;
  }
  loading.value = true;
  try {
    const r: any = await networkApi('/http-headers', { url: u });
    headers.value = r.headers ?? r;
  }
  catch (e: any) {
    // No generic headers endpoint — fall back to the existing /check-hsts endpoint.
    try {
      hsts.value = await networkApi('/check-hsts', { url: u });
      note.value = 'The backend has no generic header-enumeration endpoint; showing HSTS only via the existing /check-hsts endpoint. Full header inspection requires a backend that exposes /http-headers.';
    }
    catch (e2: any) {
      error.value = e?.message ?? e2?.message ?? 'Header inspection failed.';
    }
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="row">
        <c-input-text v-model:value="url" label="URL" placeholder="https://example.com" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Inspecting…' : 'Inspect' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" title="Error" mt-3>
        {{ error }}
      </c-alert>
      <c-alert v-if="note" type="warning" title="Backend limitation" mt-3>
        {{ note }}
      </c-alert>
    </c-card>

    <c-card v-if="assessment.length" mt-4 title="Security headers">
      <div v-for="h in assessment" :key="h.key" class="sh">
        <span class="dot" :style="{ background: h.present ? '#1fbf75' : '#ff5c7c' }" />
        <div class="shbody">
          <div class="shname">
            {{ h.label }} <span class="state" :style="{ color: h.present ? '#1fbf75' : '#ff5c7c' }">{{ h.present ? 'present' : 'MISSING' }}</span>
          </div>
          <div v-if="h.value" class="shval mono">
            {{ h.value }}
          </div>
          <div class="shwhy">
            {{ h.why }}
          </div>
        </div>
      </div>
    </c-card>

    <c-card v-if="headers" mt-4 title="All response headers">
      <pre class="out">{{ Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join('\n') }}</pre>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 820px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.sh { display: flex; gap: 12px; padding: 10px 0; border-bottom: 1px solid #082b2b; }
.dot { width: 12px; height: 12px; border-radius: 50%; margin-top: 5px; flex: none; }
.shname { color: #e0f0f0; font-weight: 600; }
.state { font-family: 'Courier New', monospace; font-size: 12px; }
.shval { color: #00d4c8; font-size: 12px; margin-top: 4px; word-break: break-all; }
.shwhy { color: #6f9f9b; font-size: 13px; margin-top: 3px; }
.mono { font-family: 'Courier New', monospace; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; overflow: auto; }
</style>
