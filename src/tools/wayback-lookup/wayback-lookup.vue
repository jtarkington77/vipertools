<script setup lang="ts">
import { computed, ref } from 'vue';

const url = ref('');
const loading = ref(false);
const error = ref('');
const snaps = ref<string[]>([]); // timestamps (YYYYMMDDhhmmss)

async function run() {
  error.value = '';
  snaps.value = [];
  const u = url.value.trim();
  if (!u) {
    error.value = 'Enter a URL.';
    return;
  }
  loading.value = true;
  try {
    const api = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(u)}&output=json&fl=timestamp&collapse=timestamp:8&limit=100000`;
    const res = await fetch(api);
    if (!res.ok) {
      throw new Error(`archive.org returned HTTP ${res.status}`);
    }
    const data = await res.json();
    snaps.value = Array.isArray(data) && data.length > 1 ? data.slice(1).map((r: string[]) => r[0]) : [];
  }
  catch (e: any) {
    error.value = `Wayback query failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}

function fmt(ts: string) {
  return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
}
const summary = computed(() => {
  if (!snaps.value.length) {
    return null;
  }
  const sorted = [...snaps.value].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const byYear: Record<string, number> = {};
  for (const t of sorted) {
    const y = t.slice(0, 4);
    byYear[y] = (byYear[y] ?? 0) + 1;
  }
  const max = Math.max(...Object.values(byYear));
  return {
    total: sorted.length,
    first,
    last,
    recentUrl: `https://web.archive.org/web/${last}/${url.value.trim()}`,
    years: Object.entries(byYear).sort(([a], [b]) => a.localeCompare(b)).map(([y, n]) => ({ y, n, pct: Math.round((n / max) * 100) })),
  };
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Public archive query" mb-3>
      Queries the Internet Archive CDX API directly from your browser. Only the URL is sent to archive.org.
    </c-alert>

    <c-card>
      <div class="row">
        <c-input-text v-model:value="url" label="URL" placeholder="https://example.com/page" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Querying…' : 'Look up' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-2>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="summary">
      <c-card mt-4 title="Summary">
        <table class="kv">
          <tbody>
            <tr><td>Total snapshots</td><td class="mono">{{ summary.total.toLocaleString() }}</td></tr>
            <tr><td>First archived</td><td class="mono">{{ fmt(summary.first) }}</td></tr>
            <tr><td>Last archived</td><td class="mono">{{ fmt(summary.last) }}</td></tr>
            <tr><td>Most recent</td><td><c-link :href="summary.recentUrl" target="_blank">Open latest snapshot ↗</c-link></td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card mt-3 title="Snapshots per year">
        <div v-for="row in summary.years" :key="row.y" class="ybar">
          <span class="yl">{{ row.y }}</span>
          <span class="track"><span class="fill" :style="{ width: `${row.pct}%` }" /></span>
          <span class="yn">{{ row.n }}</span>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 35%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.ybar { display: flex; align-items: center; gap: 12px; padding: 4px 0; }
.yl { width: 52px; flex: none; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 13px; }
.track { flex: 1; height: 12px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; overflow: hidden; }
.fill { display: block; height: 100%; background: #00d4c8; }
.yn { width: 50px; flex: none; text-align: right; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; }
</style>
