<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';
import { networkApi } from '@/utils/network-utils-api';

const { copy } = useCopy();
const input = ref('');
const running = ref(false);
const progress = ref(0);
const total = ref(0);
const note = ref('');

interface Row { domain: string; registrar: string; expiry: string; days: number | null; error?: string }
const rows = ref<Row[]>([]);

function extractExpiry(parsed: any, raw: string): string | null {
  if (parsed) {
    const v = parsed.expiration_date ?? parsed.expires ?? parsed.registry_expiry_date ?? parsed.expiry_date;
    if (v) {
      return Array.isArray(v) ? String(v[0]) : String(v);
    }
  }
  const m = raw?.match(/(?:Registry Expiry Date|Expiration Date|Expiry Date|paid-till|renewal date)\s*:?\s*([0-9T:.Z+-]{8,})/i);
  return m ? m[1] : null;
}
function extractRegistrar(parsed: any, raw: string): string {
  if (parsed?.registrar) {
    return Array.isArray(parsed.registrar) ? parsed.registrar[0] : String(parsed.registrar);
  }
  const m = raw?.match(/Registrar:\s*(.+)/i);
  return m ? m[1].trim() : '—';
}

const colorOf = (d: number | null) => (d == null ? '#6f9f9b' : d < 30 ? '#ff5c7c' : d <= 90 ? '#f5a623' : '#1fbf75');

async function run() {
  note.value = '';
  rows.value = [];
  const domains = input.value.split(/\r?\n|,/).map(s => s.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean).slice(0, 20);
  if (!domains.length) {
    note.value = 'Enter at least one domain.';
    return;
  }
  running.value = true;
  total.value = domains.length;
  progress.value = 0;
  for (const d of domains) {
    try {
      const r: any = await networkApi('/whois', { domain: d });
      if (r?.ok === false || (!r?.parsed && !r?.raw)) {
        rows.value.push({ domain: d, registrar: '—', expiry: '—', days: null, error: r?.error ?? 'WHOIS failed' });
      }
      else {
        const exp = extractExpiry(r.parsed, r.raw ?? '');
        const ts = exp ? Date.parse(exp) : Number.NaN;
        rows.value.push({
          domain: d,
          registrar: extractRegistrar(r.parsed, r.raw ?? ''),
          expiry: exp ?? 'unknown',
          days: Number.isNaN(ts) ? null : Math.floor((ts - Date.now()) / 864e5),
        });
      }
    }
    catch (e: any) {
      rows.value.push({ domain: d, registrar: '—', expiry: '—', days: null, error: e?.message ?? 'backend unavailable' });
    }
    progress.value++;
    if (progress.value < domains.length) {
      await new Promise(r => setTimeout(r, 500)); // rate limit
    }
  }
  rows.value.sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9));
  running.value = false;
}

const summary = computed(() => rows.value.map(r =>
  r.error ? `${r.domain}: ERROR ${r.error}` : `${r.domain}: ${r.expiry} (${r.days ?? '?'}d) — ${r.registrar}`).join('\n'));
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="Backend WHOIS" mb-3>
      WHOIS lookups go through the self-hosted network backend, processed sequentially with a 500&nbsp;ms delay to avoid rate-limiting.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Domains (one per line, max 20)" multiline :rows="6" monospace placeholder="example.com&#10;mydomain.net" />
      <c-button mt-2 :disabled="running" @click="run">
        {{ running ? `Checking ${progress}/${total}…` : 'Check expiry' }}
      </c-button>
      <c-alert v-if="note" type="warning" mt-3>
        {{ note }}
      </c-alert>
      <div v-if="running" class="track" mt-3>
        <span class="fill" :style="{ width: `${total ? (progress / total) * 100 : 0}%` }" />
      </div>
    </c-card>

    <c-card v-if="rows.length" mt-4 title="Results (soonest first)">
      <table class="t">
        <thead><tr><th>Domain</th><th>Registrar</th><th>Expiry</th><th>Days</th></tr></thead>
        <tbody>
          <tr v-for="(r, i) in rows" :key="i">
            <td class="mono">
              {{ r.domain }}
            </td>
            <td>{{ r.registrar }}</td>
            <td class="mono">
              {{ r.error ? '—' : r.expiry }}
            </td>
            <td>
              <span v-if="r.error" class="err">{{ r.error }}</span>
              <span v-else class="days" :style="{ color: colorOf(r.days) }">{{ r.days == null ? 'unknown' : r.days < 0 ? `expired ${-r.days}d` : `${r.days}d` }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <c-button size="small" mt-3 @click="copy(summary, { notificationMessage: 'Summary copied' })">
        Copy summary
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.track { height: 10px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 5px; overflow: hidden; }
.fill { display: block; height: 100%; background: #00d4c8; transition: width 0.2s ease; }
.t { width: 100%; border-collapse: collapse; font-size: 13px; }
.t th { text-align: left; color: #00d4c8; padding: 8px 10px; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 7px 10px; border-bottom: 1px solid #082b2b; color: #e0f0f0; }
.mono { font-family: 'Courier New', monospace; }
.days { font-family: 'Courier New', monospace; font-weight: 700; }
.err { color: #ff5c7c; font-size: 12px; }
</style>
