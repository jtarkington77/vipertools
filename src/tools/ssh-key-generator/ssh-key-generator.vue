<script setup lang="ts">
import { computed, ref } from 'vue';
import { generateSshKey } from './ssh-key-generator.service';
import type { SshKeyResult } from './ssh-key-generator.service';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const algorithm = ref<'rsa' | 'ecdsa' | 'ed25519'>('ed25519');
const algoOpts = [
  { label: 'Ed25519', value: 'ed25519' },
  { label: 'RSA', value: 'rsa' },
  { label: 'ECDSA', value: 'ecdsa' },
];
const rsaBits = ref('4096');
const rsaOpts = [{ label: '2048', value: '2048' }, { label: '4096', value: '4096' }];
const ecCurve = ref<'P-256' | 'P-384' | 'P-521'>('P-256');
const ecOpts = [
  { label: 'nistp256', value: 'P-256' },
  { label: 'nistp384', value: 'P-384' },
  { label: 'nistp521', value: 'P-521' },
];
const comment = ref('');
const passphrase = ref('');

const loading = ref(false);
const error = ref('');
const result = ref<SshKeyResult | null>(null);

async function generate() {
  error.value = '';
  result.value = null;
  loading.value = true;
  try {
    result.value = await generateSshKey({
      algorithm: algorithm.value,
      rsaBits: Number(rsaBits.value),
      ecCurve: ecCurve.value,
      comment: comment.value,
    });
  }
  catch (e: any) {
    error.value = algorithm.value === 'ed25519'
      ? `Ed25519 generation failed — your browser may not support Web Crypto Ed25519. Try RSA or ECDSA. (${e?.message ?? e})`
      : `Key generation failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}

function download(content: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const showPassphraseNote = computed(() => passphrase.value.trim().length > 0 && result.value !== null);
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Keys are generated with the Web Crypto API in your browser. Nothing is uploaded.
    </c-alert>

    <c-card>
      <div class="grid">
        <c-select v-model:value="algorithm" :options="algoOpts" label="Algorithm" />
        <c-select v-if="algorithm === 'rsa'" v-model:value="rsaBits" :options="rsaOpts" label="RSA key size (bits)" />
        <c-select v-if="algorithm === 'ecdsa'" v-model:value="ecCurve" :options="ecOpts" label="ECDSA curve" />
        <c-input-text v-model:value="comment" label="Key comment" placeholder="user@hostname or email" />
        <c-input-text v-model:value="passphrase" label="Passphrase (optional)" type="password" placeholder="protects the private key" />
      </div>
      <c-button mt-3 :loading="loading" :disabled="loading" @click="generate">
        {{ loading ? 'Generating…' : 'Generate key pair' }}
      </c-button>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Key info">
        <div class="meta">
          Algorithm: <span class="t">{{ result.algorithmLabel }}</span> &nbsp;·&nbsp;
          Size: <span class="t">{{ result.bits }} bits</span>
        </div>
        <div class="meta">
          Fingerprint: <span class="t">{{ result.fingerprintSha256 }}</span>
        </div>
      </c-card>

      <c-alert v-if="showPassphraseNote" type="info" title="About the passphrase" mt-4>
        The browser's Web Crypto API cannot emit the native <em>encrypted</em> OpenSSH private key format.
        The private key below is unencrypted. To add your passphrase, save it then run:
        <code>ssh-keygen -p -f {{ result.privateFileName }}</code>
      </c-alert>

      <c-card mt-4 title="Public key (OpenSSH)">
        <pre class="out">{{ result.publicKeyOpenSsh }}</pre>
        <div class="actions">
          <c-button size="small" @click="copy(result.publicKeyOpenSsh, { notificationMessage: 'Public key copied' })">
            Copy
          </c-button>
          <c-button size="small" @click="download(result.publicKeyOpenSsh, result.privateFileName + '.pub')">
            Download {{ result.privateFileName }}.pub
          </c-button>
        </div>
      </c-card>

      <c-card mt-4 title="Private key (OpenSSH format)">
        <pre class="out">{{ result.privateKeyOpenSsh }}</pre>
        <div class="actions">
          <c-button size="small" @click="copy(result.privateKeyOpenSsh, { notificationMessage: 'Private key copied' })">
            Copy
          </c-button>
          <c-button size="small" @click="download(result.privateKeyOpenSsh, result.privateFileName)">
            Download {{ result.privateFileName }}
          </c-button>
        </div>
      </c-card>

      <c-card mt-4 title="Private key (PKCS#8 PEM)">
        <pre class="out">{{ result.privateKeyPem }}</pre>
        <div class="actions">
          <c-button size="small" @click="copy(result.privateKeyPem, { notificationMessage: 'PEM copied' })">
            Copy
          </c-button>
          <c-button size="small" @click="download(result.privateKeyPem, result.privateFileName + '.pem')">
            Download .pem
          </c-button>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.meta { color: #6f9f9b; font-size: 13px; margin-top: 4px; }
.meta .t { color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
