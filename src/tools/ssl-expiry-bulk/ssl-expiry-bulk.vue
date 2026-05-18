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

interface Row { domain: string; subject: string; issuer: string; expiry: string; days: number | null; sans: number; error?: string }
const rows = ref<Row[]>([]);

function flat(o: any): string {
  if (!o) {
    return '';
  }
  if (typeof o === 'string') {
    return o;
  }
  return Object.entries(o).map(([k, v]) => `${k}=${v}`).join(',');
}
const colorOf = (d: number | null) => (d == null ? '#6f9f9b' : d < 0 || d < 30 ? '#ff5c7c' : d <= 90 ? '#f5a623' : '#1fbf75');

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
      const r: any = await networkApi('/check-certificate', { host: d, port: 443 });
      if (r?.ok === false || r?.error) {
        rows.value.push({ domain: d, subject: '', issuer: '', expiry: '', days: null, sans: 0, error: r?.error ?? 'check failed' });
      }
      else {
        const na = r.not_after ? Date.parse(r.not_after) : Number.NaN;
        rows.value.push({
          domain: d,
          subject: flat(r.subject),
          issuer: flat(r.issuer),
          expiry: r.not_after ? String(r.not_after) : 'unknown',
          days: r.days_until_expiry ?? (Number.isNaN(na) ? null : Math.floor((na - Date.now()) / 864e5)),
          sans: Array.isArray(r.san) ? r.san.length : 0,
        });
      }
    }
    catch (e: any) {
      rows.value.push({ domain: d, subject: '', issuer: '', expiry: '', days: null, sans: 0, error: e?.message ?? 'backend unavailable' });
    }
    progress.value++;
    if (progress.value < domains.length) {
      await new Promise(r => setTimeout(r, 300));
    }
  }
  rows.value.sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9));
  running.value = false;
}

const flagged = computed(() => rows.value.filter(r => !r.error && r.days != null && r.days < 30));

function exportCsv() {
  const rs = [['domain', 'subject', 'issuer', 'expiry', 'days_left', 'san_count', 'error'],
    ...rows.value.map(r => [r.domain, r.subject, r.issuer, r.expiry, r.days ?? '', r.sans, r.error ?? ''])];
  copy(rs.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), { notificationMessage: 'CSV copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="Backend TLS check" mb-3>
      Uses the self-hosted network backend (/check-certificate), sequential with a 300&nbsp;ms delay between domains.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Domains (one per line, max 20)" multiline :rows="6" monospace placeholder="example.com&#10;api.example.com" />
      <c-button mt-2 :disabled="running" @click="run">
        {{ running ? `Checking ${progress}/${total}…` : 'Check certificates' }}
      </c-button>
      <c-alert v-if="note" type="warning" mt-3>
        {{ note }}
      </c-alert>
      <div v-if="running" class="track" mt-3>
        <span class="fill" :style="{ width: `${total ? (progress / total) * 100 : 0}%` }" />
      </div>
    </c-card>

    <c-alert v-if="flagged.length" type="error" mt-4 title="⚠ Expiring within 30 days (or expired)">
      {{ flagged.map(f => `${f.domain} (${f.days}d)`).join(', ') }}
    </c-alert>

    <c-card v-if="rows.length" mt-4 title="Results (soonest first)">
      <div class="tablewrap">
        <table class="t">
          <thead><tr><th>Domain</th><th>Subject</th><th>Issuer</th><th>Expiry</th><th>Days</th><th>SANs</th></tr></thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="i">
              <td class="mono">
                {{ r.domain }}
              </td>
              <td class="mono sm">
                {{ r.error ? '—' : r.subject }}
              </td>
              <td class="mono sm">
                {{ r.error ? '—' : r.issuer }}
              </td>
              <td class="mono">
                {{ r.error ? '—' : r.expiry }}
              </td>
              <td>
                <span v-if="r.error" class="err">{{ r.error }}</span>
                <span v-else class="days" :style="{ color: colorOf(r.days) }">{{ r.days == null ? '?' : r.days < 0 ? `exp ${-r.days}d` : `${r.days}d` }}</span>
              </td>
              <td class="mono">
                {{ r.error ? '—' : r.sans }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <c-button size="small" mt-3 @click="exportCsv">
        Export CSV
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1000px; margin: 0 auto; width: 100%; }
.track { height: 10px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 5px; overflow: hidden; }
.fill { display: block; height: 100%; background: #00d4c8; transition: width 0.2s ease; }
.tablewrap { overflow-x: auto; }
.t { width: 100%; border-collapse: collapse; font-size: 12px; }
.t th { text-align: left; color: #00d4c8; padding: 8px 10px; border-bottom: 1px solid #0a3a3a; white-space: nowrap; }
.t td { padding: 7px 10px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: top; }
.mono { font-family: 'Courier New', monospace; }
.sm { font-size: 11px; color: #6f9f9b; max-width: 220px; word-break: break-all; }
.days { font-family: 'Courier New', monospace; font-weight: 700; }
.err { color: #ff5c7c; font-size: 11px; }
</style>
