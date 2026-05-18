<script setup lang="ts">
import { computed, ref } from 'vue';
import { pki } from 'node-forge';
import { useCopy } from '@/composable/copy';
import { networkApi } from '@/utils/network-utils-api';

const { copy } = useCopy();
const mode = ref<'pem' | 'domain'>('pem');
const pemInput = ref('');
const domainInput = ref('');
const loading = ref(false);
const note = ref('');

interface Cert { label: string; subject: string; issuer: string; notAfter: number; days: number; error?: string }
const results = ref<Cert[]>([]);

function colorOf(d: number) {
  return d < 0 ? '#ff5c7c' : d < 30 ? '#ff5c7c' : d <= 90 ? '#f5a623' : '#1fbf75';
}

function parsePems() {
  results.value = [];
  note.value = '';
  const blocks = pemInput.value.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) ?? [];
  if (!blocks.length) {
    note.value = 'No PEM certificate blocks found.';
    return;
  }
  for (const b of blocks.slice(0, 20)) {
    try {
      const c = pki.certificateFromPem(b);
      const na = c.validity.notAfter.getTime();
      results.value.push({
        label: c.subject.getField('CN')?.value ?? '(cert)',
        subject: c.subject.attributes.map((a: any) => `${a.shortName}=${a.value}`).join(','),
        issuer: c.issuer.attributes.map((a: any) => `${a.shortName}=${a.value}`).join(','),
        notAfter: na,
        days: Math.floor((na - Date.now()) / 864e5),
      });
    }
    catch (e: any) {
      results.value.push({ label: '(unparseable)', subject: '', issuer: '', notAfter: 0, days: 0, error: e?.message ?? 'parse error' });
    }
  }
  sortResults();
}

async function checkDomains() {
  results.value = [];
  note.value = '';
  const domains = domainInput.value.split(/[\s,]+/).map(s => s.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean).slice(0, 20);
  if (!domains.length) {
    note.value = 'Enter at least one domain.';
    return;
  }
  loading.value = true;
  for (const d of domains) {
    try {
      const r: any = await networkApi('/check-certificate', { host: d, port: 443 });
      if (r?.ok === false || r?.error) {
        results.value.push({ label: d, subject: '', issuer: '', notAfter: 0, days: 0, error: r.error ?? 'lookup failed' });
      }
      else {
        const na = r.not_after ? Date.parse(r.not_after) : 0;
        results.value.push({
          label: d,
          subject: r.subject ? JSON.stringify(r.subject) : d,
          issuer: r.issuer ? JSON.stringify(r.issuer) : '',
          notAfter: na,
          days: r.days_until_expiry ?? (na ? Math.floor((na - Date.now()) / 864e5) : 0),
        });
      }
    }
    catch (e: any) {
      results.value.push({ label: d, subject: '', issuer: '', notAfter: 0, days: 0, error: e?.message ?? 'backend unavailable' });
    }
  }
  loading.value = false;
  sortResults();
}

function sortResults() {
  results.value.sort((a, b) => {
    if (a.error && !b.error) {
      return 1;
    }
    if (b.error && !a.error) {
      return -1;
    }
    return a.notAfter - b.notAfter;
  });
}

const summary = computed(() => results.value.map(r =>
  r.error ? `${r.label}: ERROR ${r.error}` : `${r.label}: expires ${new Date(r.notAfter).toISOString().slice(0, 10)} (${r.days}d)`).join('\n'));
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="Privacy" mb-3>
      PEM certificates are parsed entirely in your browser (node-forge). Domain checks use the self-hosted network backend.
    </c-alert>

    <c-card>
      <c-buttons-select v-model:value="mode" :options="[{ label: 'Paste PEM', value: 'pem' }, { label: 'Domain(s)', value: 'domain' }]" mb-3 />
      <template v-if="mode === 'pem'">
        <c-input-text v-model:value="pemInput" label="One or more PEM certificates (max 20)" multiline :rows="7" monospace />
        <c-button mt-2 @click="parsePems">
          Parse
        </c-button>
      </template>
      <template v-else>
        <c-input-text v-model:value="domainInput" label="Domains (one per line / comma, max 20)" multiline :rows="5" monospace placeholder="example.com&#10;mydomain.net" />
        <c-button mt-2 :disabled="loading" @click="checkDomains">
          {{ loading ? 'Checking…' : 'Check domains' }}
        </c-button>
      </template>
      <c-alert v-if="note" type="warning" mt-3>
        {{ note }}
      </c-alert>
    </c-card>

    <c-card v-if="results.length" mt-4 title="Certificates (soonest expiry first)">
      <div v-for="(r, i) in results" :key="i" class="row" :style="{ borderLeftColor: r.error ? '#6f9f9b' : colorOf(r.days) }">
        <div class="rh">
          <span class="lbl">{{ r.label }}</span>
          <span v-if="!r.error" class="days" :style="{ color: colorOf(r.days) }">
            {{ r.days < 0 ? `EXPIRED ${-r.days}d ago` : `${r.days} days` }}
          </span>
          <span v-else class="err">{{ r.error }}</span>
        </div>
        <div v-if="!r.error" class="rd">
          <div>Expires: <span class="mono">{{ new Date(r.notAfter).toISOString().replace('T', ' ').slice(0, 19) }} UTC</span></div>
          <div>Subject: <span class="mono">{{ r.subject }}</span></div>
          <div>Issuer: <span class="mono">{{ r.issuer }}</span></div>
        </div>
      </div>
      <c-button size="small" mt-3 @click="copy(summary, { notificationMessage: 'Summary copied' })">
        Copy summary
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.row { border-left: 3px solid #6f9f9b; padding: 10px 14px; margin-bottom: 10px; background: #020d0d; border-radius: 4px; }
.rh { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.lbl { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; }
.days { font-family: 'Courier New', monospace; font-weight: 700; }
.err { color: #ff5c7c; font-size: 13px; }
.rd { color: #6f9f9b; font-size: 12px; margin-top: 6px; line-height: 1.6; }
.mono { font-family: 'Courier New', monospace; color: #e0f0f0; word-break: break-all; }
</style>
