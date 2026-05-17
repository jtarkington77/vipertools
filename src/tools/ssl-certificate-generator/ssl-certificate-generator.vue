<script setup lang="ts">
import { ref } from 'vue';
import { type CertConfig, generateSelfSigned } from './ssl-certificate-generator.service';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const form = ref<Omit<CertConfig, 'days'>>({
  commonName: 'example.local',
  organization: 'VenomousViper Labs',
  country: 'US',
  state: 'CA',
  city: 'San Francisco',
  bits: 2048,
  sans: [],
});
const daysStr = ref('365');
const sanInput = ref('');
const loading = ref(false);
const error = ref('');
const out = ref<Awaited<ReturnType<typeof generateSelfSigned>> | null>(null);
const bitsOpts = [{ label: '2048', value: 2048 }, { label: '4096', value: 4096 }];

function addSan() {
  const v = sanInput.value.trim();
  if (v && !form.value.sans.includes(v)) {
    form.value.sans.push(v);
  }
  sanInput.value = '';
}
function rmSan(s: string) {
  form.value.sans = form.value.sans.filter(x => x !== s);
}

async function gen() {
  error.value = '';
  out.value = null;
  if (!form.value.commonName.trim()) {
    error.value = 'Common Name is required.';
    return;
  }
  loading.value = true;
  try {
    out.value = await generateSelfSigned({ ...form.value, days: Number(daysStr.value) || 365 });
  }
  catch (e: any) {
    error.value = `Generation failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}
function download(content: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/x-pem-file' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      The key pair and certificate are generated entirely in your browser (node-forge). The private key never leaves this page.
    </c-alert>
    <c-card title="Certificate details">
      <div class="grid">
        <c-input-text v-model:value="form.commonName" label="Common Name (CN)" placeholder="example.local" />
        <c-input-text v-model:value="form.organization" label="Organization" />
        <c-input-text v-model:value="form.country" label="Country (2-letter)" />
        <c-input-text v-model:value="form.state" label="State / Province" />
        <c-input-text v-model:value="form.city" label="City" />
        <c-input-text v-model:value="daysStr" label="Valid for (days)" />
        <c-select v-model:value="form.bits" :options="bitsOpts" label="Key size" />
      </div>
      <div class="san">
        <c-input-text v-model:value="sanInput" label="Subject Alternative Names" placeholder="dns name or IP, then Add" @keyup.enter="addSan" />
        <c-button @click="addSan">
          Add
        </c-button>
      </div>
      <div v-if="form.sans.length" class="tags">
        <span v-for="s in form.sans" :key="s" class="tag">{{ s }} <button @click="rmSan(s)">×</button></span>
      </div>
      <c-button mt-3 :disabled="loading" @click="gen">
        {{ loading ? 'Generating key pair…' : 'Generate certificate' }}
      </c-button>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="out">
      <c-card mt-4 title="Summary">
        <table class="kv">
          <tbody>
            <tr><td>SHA-256 fingerprint</td><td class="mono">{{ out.fingerprint }}</td></tr>
            <tr><td>Expires</td><td class="mono">{{ out.expiry }}</td></tr>
            <tr><td>SANs</td><td class="mono">{{ out.sans.join(', ') || '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>
      <c-card mt-4 title="Certificate (PEM)">
        <c-input-text :value="out.certPem" multiline :rows="8" monospace readonly />
        <div class="acts">
          <c-button @click="copy(out.certPem, { notificationMessage: 'Certificate copied' })">
            Copy
          </c-button>
          <c-button variant="text" @click="download(out.certPem, 'certificate.crt')">
            Download .crt
          </c-button>
        </div>
      </c-card>
      <c-card mt-4 title="Private key (PEM)">
        <c-input-text :value="out.keyPem" multiline :rows="8" monospace readonly />
        <div class="acts">
          <c-button @click="copy(out.keyPem, { notificationMessage: 'Private key copied' })">
            Copy
          </c-button>
          <c-button variant="text" @click="download(out.keyPem, 'private.key')">
            Download .key
          </c-button>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 820px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.san { display: flex; gap: 10px; align-items: flex-end; margin-top: 12px; }
.tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.tag { background: rgba(0, 212, 200, 0.12); border: 1px solid #0a3a3a; color: #00d4c8; padding: 3px 10px; border-radius: 4px; font-family: 'Courier New', monospace; font-size: 13px; }
.tag button { background: none; border: none; color: #ff5c7c; cursor: pointer; font-size: 14px; }
.acts { display: flex; gap: 10px; margin-top: 10px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 35%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
</style>
