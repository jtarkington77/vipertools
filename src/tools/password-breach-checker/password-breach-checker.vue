<script setup lang="ts">
import { ref } from 'vue';

const pwd = ref('');
const loading = ref(false);
const error = ref('');
const result = ref<{ found: boolean; count: number } | null>(null);

async function sha1Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

async function check() {
  error.value = '';
  result.value = null;
  if (!pwd.value) {
    error.value = 'Enter a password to check.';
    return;
  }
  loading.value = true;
  try {
    const hash = await sha1Hex(pwd.value);
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
    if (!res.ok) {
      throw new Error(`HIBP returned HTTP ${res.status}`);
    }
    const body = await res.text();
    const hit = body.split('\n').map(l => l.trim().split(':')).find(([s]) => s === suffix);
    result.value = hit ? { found: true, count: Number(hit[1]) } : { found: false, count: 0 };
  }
  catch (e: any) {
    error.value = `Check failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="How this stays private (k-anonymity)" mb-3>
      Your password is SHA-1 hashed <strong>in your browser</strong>. Only the <strong>first 5 characters</strong> of that hash
      are sent to Have I Been Pwned, which returns every breached hash sharing that prefix. The match is then
      checked locally. Your password and full hash never leave this page.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="pwd" label="Password to check" type="password" placeholder="Type a password…" @keyup.enter="check" />
      <c-button mt-3 :disabled="loading" @click="check">
        {{ loading ? 'Checking…' : 'Check breaches' }}
      </c-button>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="result" mt-4 class="res" :class="result.found ? 'bad' : 'ok'">
      <div class="big">
        {{ result.found ? '✗ FOUND IN BREACHES' : '✓ NOT FOUND' }}
      </div>
      <div class="sub">
        <template v-if="result.found">
          This password has appeared in <strong>{{ result.count.toLocaleString() }}</strong> known breaches. Do not use it.
        </template>
        <template v-else>
          This password was not found in the Have I Been Pwned dataset. (Absence is not a guarantee of strength.)
        </template>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.res { border-width: 2px !important; text-align: center; padding: 24px !important; }
.res.ok { border-color: #1fbf75 !important; }
.res.bad { border-color: #ff5c7c !important; }
.big { font-family: 'Courier New', monospace; font-size: 24px; font-weight: 700; }
.res.ok .big { color: #1fbf75; }
.res.bad .big { color: #ff5c7c; }
.sub { color: #e0f0f0; margin-top: 10px; line-height: 1.5; }
</style>
