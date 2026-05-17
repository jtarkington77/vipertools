<script setup lang="ts">
import { computed, ref } from 'vue';

const a = ref('');
const b = ref('');

function detect(h: string): string {
  const v = h.trim().replace(/^0x/i, '');
  if (!v) {
    return '—';
  }
  if (!/^[a-f0-9]+$/i.test(v)) {
    return 'not a hex hash';
  }
  return ({ 32: 'MD5', 40: 'SHA-1 / RIPEMD-160', 56: 'SHA-224 / SHA3-224', 64: 'SHA-256 / SHA3-256', 96: 'SHA-384 / SHA3-384', 128: 'SHA-512 / SHA3-512' } as Record<number, string>)[v.length] ?? `unknown (${v.length} chars)`;
}

const norm = (h: string) => h.trim().toLowerCase().replace(/^0x/i, '');
const result = computed(() => {
  if (!a.value.trim() || !b.value.trim()) {
    return null;
  }
  return norm(a.value) === norm(b.value);
});
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text v-model:value="a" label="Hash A" placeholder="Paste the first hash…" monospace mb-1 />
      <div class="meta">
        Detected: <span class="t">{{ detect(a) }}</span>
      </div>
      <c-input-text v-model:value="b" label="Hash B" placeholder="Paste the second hash…" monospace mt-3 mb-1 />
      <div class="meta">
        Detected: <span class="t">{{ detect(b) }}</span>
      </div>
    </c-card>

    <c-card v-if="result !== null" mt-4 class="res" :class="result ? 'ok' : 'bad'">
      <div class="big">
        {{ result ? '✓ MATCH' : '✗ NO MATCH' }}
      </div>
      <div class="sub">
        {{ result ? 'The two hashes are identical (case-insensitive).' : 'The hashes differ.' }}
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.meta { color: #6f9f9b; font-size: 13px; margin-top: 4px; }
.meta .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.res { border-width: 2px !important; text-align: center; padding: 26px !important; }
.res.ok { border-color: #1fbf75 !important; }
.res.bad { border-color: #ff5c7c !important; }
.big { font-family: 'Courier New', monospace; font-size: 30px; font-weight: 700; }
.res.ok .big { color: #1fbf75; }
.res.bad .big { color: #ff5c7c; }
.sub { color: #e0f0f0; margin-top: 8px; }
</style>
