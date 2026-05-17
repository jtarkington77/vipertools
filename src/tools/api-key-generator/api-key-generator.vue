<script setup lang="ts">
import { ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const format = ref('hex');
const formatOpts = [
  { label: 'Hex', value: 'hex' },
  { label: 'Base64', value: 'base64' },
  { label: 'Base64 URL-safe', value: 'base64url' },
  { label: 'UUID v4', value: 'uuid' },
  { label: 'Alphanumeric', value: 'alnum' },
];
const length = ref('32');
const quantity = ref('5');
const prefix = ref('');
const keys = ref<string[]>([]);
const error = ref('');

function randBytes(n: number): Uint8Array {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}
function b64(bytes: Uint8Array, url: boolean): string {
  let s = btoa(String.fromCharCode(...bytes));
  if (url) {
    s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return s;
}
function alnum(len: number): string {
  const cs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const a = randBytes(len);
  return Array.from(a, b => cs[b % cs.length]).join('');
}

function generate() {
  error.value = '';
  const len = Math.min(512, Math.max(8, Number(length.value) || 32));
  const q = Math.min(20, Math.max(1, Number(quantity.value) || 1));
  keys.value = Array.from({ length: q }, () => {
    let k = '';
    switch (format.value) {
      case 'hex': k = Array.from(randBytes(Math.ceil(len / 2)), b => b.toString(16).padStart(2, '0')).join('').slice(0, len); break;
      case 'base64': k = b64(randBytes(Math.ceil(len * 3 / 4)), false).slice(0, len); break;
      case 'base64url': k = b64(randBytes(Math.ceil(len * 3 / 4)), true).slice(0, len); break;
      case 'uuid': k = crypto.randomUUID(); break;
      case 'alnum': k = alnum(len); break;
    }
    return prefix.value + k;
  });
}
generate();
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Keys are generated with crypto.getRandomValues() entirely in your browser.
    </c-alert>
    <c-card>
      <div class="grid">
        <c-select v-model:value="format" :options="formatOpts" label="Format" />
        <c-input-text v-model:value="length" label="Length (chars)" :disabled="format === 'uuid'" />
        <c-input-text v-model:value="quantity" label="How many (1-20)" />
        <c-input-text v-model:value="prefix" label="Prefix (optional)" placeholder="sk_live_" />
      </div>
      <c-button mt-3 @click="generate">
        Generate
      </c-button>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>
    <c-card v-if="keys.length" mt-4 title="Keys">
      <div v-for="(k, i) in keys" :key="i" class="kr">
        <code>{{ k }}</code>
        <c-button size="small" variant="text" circle title="Copy" @click="copy(k, { notificationMessage: 'Key copied' })">
          <icon-mdi-content-copy />
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.kr { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.kr code { flex: 1; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 8px 10px; color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
</style>
