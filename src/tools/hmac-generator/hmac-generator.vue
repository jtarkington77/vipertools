<script setup lang="ts">
import { ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const mode = ref<'text' | 'file'>('text');
const text = ref('');
const fileData = ref<ArrayBuffer | null>(null);
const fileName = ref('');
const keyStr = ref('');
const algo = ref('SHA-256');
const outFmt = ref('hex');
const result = ref('');
const loading = ref(false);
const error = ref('');

const algoOpts = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map(v => ({ label: `HMAC-${v.replace('-', '')}`, value: v }));
const fmtOpts = [{ label: 'Hex', value: 'hex' }, { label: 'Base64', value: 'base64' }];

async function onFile(f: File) {
  fileName.value = f.name;
  fileData.value = await f.arrayBuffer();
}

function toHex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function toB64(buf: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

async function compute() {
  error.value = '';
  result.value = '';
  if (!keyStr.value) {
    error.value = 'Enter a key.';
    return;
  }
  const data = mode.value === 'file' ? fileData.value : new TextEncoder().encode(text.value).buffer;
  if (!data) {
    error.value = mode.value === 'file' ? 'Select a file.' : 'Enter a message.';
    return;
  }
  loading.value = true;
  try {
    const key = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(keyStr.value),
      { name: 'HMAC', hash: algo.value }, false, ['sign'],
    );
    const sig = await crypto.subtle.sign('HMAC', key, data);
    result.value = outFmt.value === 'hex' ? toHex(sig) : toB64(sig);
  }
  catch (e: any) {
    error.value = `HMAC failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Computed with the Web Crypto API entirely in your browser.
    </c-alert>
    <c-card>
      <div class="tabs">
        <c-button :variant="mode === 'text' ? 'basic' : 'text'" @click="mode = 'text'">
          Text
        </c-button>
        <c-button :variant="mode === 'file' ? 'basic' : 'text'" @click="mode = 'file'">
          File
        </c-button>
      </div>
      <c-input-text v-if="mode === 'text'" v-model:value="text" label="Message" multiline :rows="4" placeholder="Message to authenticate…" />
      <template v-else>
        <c-file-upload title="Drag &amp; drop a file, or click to select" @file-upload="onFile" />
        <div v-if="fileName" class="fn">
          {{ fileName }}
        </div>
      </template>
      <c-input-text v-model:value="keyStr" label="Key" placeholder="Secret key" type="password" mt-3 />
      <div class="grid">
        <c-select v-model:value="algo" :options="algoOpts" label="Algorithm" />
        <c-select v-model:value="outFmt" :options="fmtOpts" label="Output format" />
      </div>
      <c-button mt-3 :disabled="loading" @click="compute">
        {{ loading ? 'Computing…' : 'Compute HMAC' }}
      </c-button>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>
    <c-card v-if="result" mt-4 title="HMAC">
      <code class="out">{{ result }}</code>
      <c-button mt-3 @click="copy(result, { notificationMessage: 'HMAC copied' })">
        Copy
      </c-button>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.tabs { display: flex; gap: 8px; margin-bottom: 14px; }
.fn { margin-top: 8px; color: #00d4c8; font-family: 'Courier New', monospace; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
.out { display: block; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
</style>
