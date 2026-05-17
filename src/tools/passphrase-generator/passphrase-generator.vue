<script setup lang="ts">
import { computed, ref } from 'vue';
import effWordlist from 'diceware-wordlist-en-eff';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

// Embedded EFF large wordlist (bundled at build time — no external fetch).
const WORDS: string[] = Object.values(effWordlist as Record<string, string>);

const wordCount = ref('5');
const separator = ref('-');
const sepOptions = [
  { label: 'Dash (-)', value: '-' },
  { label: 'Space ( )', value: ' ' },
  { label: 'Underscore (_)', value: '_' },
  { label: 'Dot (.)', value: '.' },
  { label: 'None', value: '' },
];
const capitalize = ref(true);
const addNumber = ref(true);
const addSymbol = ref(false);
const quantity = ref('3');
const list = ref<string[]>([]);

function rnd(max: number): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % max;
}

function makeOne(): string {
  const n = Math.min(8, Math.max(3, Number(wordCount.value) || 5));
  let words = Array.from({ length: n }, () => {
    const w = WORDS[rnd(WORDS.length)];
    return capitalize.value ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  });
  let phrase = words.join(separator.value);
  if (addNumber.value) {
    phrase += (separator.value || '') + rnd(100);
  }
  if (addSymbol.value) {
    phrase += '!@#$%&*'[rnd(7)];
  }
  return phrase;
}

function generate() {
  const q = Math.min(5, Math.max(1, Number(quantity.value) || 1));
  list.value = Array.from({ length: q }, makeOne);
}

const entropy = computed(() => {
  const n = Math.min(8, Math.max(3, Number(wordCount.value) || 5));
  let bits = n * Math.log2(WORDS.length);
  if (addNumber.value) {
    bits += Math.log2(100);
  }
  if (addSymbol.value) {
    bits += Math.log2(7);
  }
  return Math.round(bits);
});

const crack = computed(() => {
  // Offline, 1e12 guesses/sec
  const secs = 2 ** entropy.value / 1e12;
  if (!isFinite(secs)) {
    return 'effectively forever';
  }
  const yrs = secs / 31557600;
  if (yrs < 1) {
    return `${Math.max(1, Math.round(secs))} seconds`;
  }
  if (yrs > 1e9) {
    return `${(yrs / 1e9).toExponential(2)} billion years`;
  }
  return `${Math.round(yrs).toLocaleString()} years`;
});

generate();
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Generated client-side from the embedded EFF large wordlist ({{ WORDS.length }} words) using crypto.getRandomValues().
    </c-alert>
    <c-card>
      <div class="grid">
        <c-input-text v-model:value="wordCount" label="Words (3-8)" class="w" />
        <c-select v-model:value="separator" :options="sepOptions" label="Separator" />
        <c-input-text v-model:value="quantity" label="How many (1-5)" class="w" />
      </div>
      <div class="toggles">
        <label><input v-model="capitalize" type="checkbox"> Capitalize words</label>
        <label><input v-model="addNumber" type="checkbox"> Add number</label>
        <label><input v-model="addSymbol" type="checkbox"> Add symbol</label>
      </div>
      <div class="ent">
        Entropy: <span class="t">{{ entropy }} bits</span> · Offline crack (1e12/s): <span class="t">{{ crack }}</span>
      </div>
      <c-button mt-3 @click="generate">
        Generate
      </c-button>
    </c-card>

    <c-card v-if="list.length" mt-4 title="Passphrases">
      <div v-for="(p, i) in list" :key="i" class="pw">
        <code>{{ p }}</code>
        <c-button size="small" variant="text" circle title="Copy" @click="copy(p, { notificationMessage: 'Passphrase copied' })">
          <icon-mdi-content-copy />
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.grid { display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end; }
.w { width: 150px; flex: none; }
.toggles { display: flex; gap: 16px; margin-top: 14px; flex-wrap: wrap; }
.toggles label { color: #e0f0f0; display: flex; gap: 6px; align-items: center; cursor: pointer; }
.toggles input { accent-color: #00d4c8; }
.ent { margin-top: 14px; color: #6f9f9b; }
.ent .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.pw { display: flex; align-items: center; gap: 12px; padding: 5px 0; }
.pw code { flex: 1; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 9px 12px; color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; font-size: 15px; }
</style>
