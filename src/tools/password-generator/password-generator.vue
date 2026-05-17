<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const length = ref(20);
const useUpper = ref(true);
const useLower = ref(true);
const useNumbers = ref(true);
const useSymbols = ref(true);
const noAmbiguous = ref(false);
const exclude = ref('');
const quantity = ref('4');
const generated = ref<string[]>([]);

function secureRandom(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

function buildCharset(): string {
  let cs = '';
  if (useUpper.value) {
    cs += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  }
  if (useLower.value) {
    cs += 'abcdefghijklmnopqrstuvwxyz';
  }
  if (useNumbers.value) {
    cs += '0123456789';
  }
  if (useSymbols.value) {
    cs += '!@#$%^&*()-_=+[]{};:,.<>?';
  }
  if (noAmbiguous.value) {
    cs = cs.replace(/[0Ol1I]/g, '');
  }
  const ex = new Set(exclude.value.split(''));
  return [...cs].filter(c => !ex.has(c)).join('');
}

function entropyBits(pw: string): number {
  let pool = 0;
  if (/[a-z]/.test(pw)) {
    pool += 26;
  }
  if (/[A-Z]/.test(pw)) {
    pool += 26;
  }
  if (/\d/.test(pw)) {
    pool += 10;
  }
  if (/[^a-z0-9]/i.test(pw)) {
    pool += 32;
  }
  return Math.round(pw.length * Math.log2(pool || 1));
}
function rate(bits: number) {
  return bits < 40 ? { t: 'Weak', c: '#ff5c7c' } : bits < 60 ? { t: 'Fair', c: '#f5a623' } : bits < 80 ? { t: 'Strong', c: '#1fbf75' } : { t: 'Excellent', c: '#1fbf75' };
}

const genError = ref('');
function generate() {
  genError.value = '';
  const cs = buildCharset();
  if (cs.length < 2) {
    genError.value = 'Character set is too small — enable more options or remove exclusions.';
    generated.value = [];
    return;
  }
  const n = Math.min(10, Math.max(1, Number(quantity.value) || 1));
  const len = Math.min(128, Math.max(8, Number(length.value) || 8));
  generated.value = Array.from({ length: n }, () =>
    Array.from({ length: len }, () => cs[secureRandom(cs.length)]).join(''));
}

// ---- Strengthen mode ----
const base = ref('LakeCharles');
const SUBS: Record<string, string> = { a: '@', e: '3', s: '$', o: '0', i: '!', l: '1' };
const SYMS = ['!', '#', '$', '%', '&', '*', '@'];

const strengthened = computed(() => {
  const w = base.value.trim();
  if (!w) {
    return [];
  }
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const subAll = (s: string) => s.replace(/[aesoil]/gi, c => SUBS[c.toLowerCase()] ?? c);
  const yr = String(new Date().getFullYear());
  const variations: { value: string; transforms: string[] }[] = [
    { value: `${cap(subAll(w))}${secureRandom(90) + 10}`, transforms: ['leet substitutions (a→@, e→3, s→$, o→0, i→!, l→1)', 'capitalised first letter', 'appended 2 random digits'] },
    { value: `${subAll(w)}_${SYMS[secureRandom(SYMS.length)]}${secureRandom(900) + 100}`, transforms: ['leet substitutions', 'separator + random symbol', 'appended 3 random digits'] },
    { value: `${w.split('').map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('')}${SYMS[secureRandom(SYMS.length)]}${yr}`, transforms: ['alternating case', 'random symbol', `appended year ${yr}`] },
    { value: `${SYMS[secureRandom(SYMS.length)]}${cap(subAll(w))}${secureRandom(100)}${SYMS[secureRandom(SYMS.length)]}`, transforms: ['leading + trailing symbols', 'leet substitutions', 'capitalised', 'inserted random number'] },
    { value: `${subAll(cap(w))}${cap(subAll(w)).split('').reverse().join('').slice(0, 3)}${secureRandom(90) + 10}`, transforms: ['leet substitutions', 'appended reversed fragment', 'appended digits'] },
  ];
  return variations.map(v => ({ ...v, bits: entropyBits(v.value), rating: rate(entropyBits(v.value)) }));
});
const baseRating = computed(() => rate(entropyBits(base.value)));
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      100% client-side — generated with crypto.getRandomValues(). Nothing is sent anywhere.
    </c-alert>
    <n-tabs type="line" animated>
      <n-tab-pane name="gen" tab="Generate">
        <c-card>
          <div class="opt">
            Length: <strong class="t">{{ length }}</strong>
          </div>
          <n-slider v-model:value="length" :min="8" :max="128" />
          <div class="toggles">
            <label><input v-model="useUpper" type="checkbox"> Uppercase</label>
            <label><input v-model="useLower" type="checkbox"> Lowercase</label>
            <label><input v-model="useNumbers" type="checkbox"> Numbers</label>
            <label><input v-model="useSymbols" type="checkbox"> Symbols</label>
            <label><input v-model="noAmbiguous" type="checkbox"> No ambiguous (0 O l 1 I)</label>
          </div>
          <c-input-text v-model:value="exclude" label="Exclude characters" placeholder="e.g. {}[]" mt-2 />
          <div class="row">
            <c-input-text v-model:value="quantity" label="How many (1-10)" class="w" />
            <c-button @click="generate">
              Generate
            </c-button>
          </div>
          <c-alert v-if="genError" type="error" mt-3>
            {{ genError }}
          </c-alert>
        </c-card>
        <c-card v-if="generated.length" mt-3 title="Generated">
          <div v-for="(p, i) in generated" :key="i" class="pw">
            <code>{{ p }}</code>
            <span class="bits" :style="{ color: rate(entropyBits(p)).c }">{{ entropyBits(p) }} bits · {{ rate(entropyBits(p)).t }}</span>
            <c-button size="small" variant="text" circle title="Copy" @click="copy(p, { notificationMessage: 'Password copied' })">
              <icon-mdi-content-copy />
            </c-button>
          </div>
        </c-card>
      </n-tab-pane>

      <n-tab-pane name="str" tab="Strengthen">
        <c-card>
          <c-input-text v-model:value="base" label="Word or existing password" placeholder="e.g. LakeCharles" />
          <div v-if="base" class="orig">
            Original strength: <span :style="{ color: baseRating.c }">{{ entropyBits(base) }} bits · {{ baseRating.t }}</span>
          </div>
        </c-card>
        <c-card v-for="(v, i) in strengthened" :key="i" mt-3>
          <div class="pw">
            <code>{{ v.value }}</code>
            <span class="bits" :style="{ color: v.rating.c }">{{ v.bits }} bits · {{ v.rating.t }}</span>
            <c-button size="small" variant="text" circle title="Copy" @click="copy(v.value, { notificationMessage: 'Variation copied' })">
              <icon-mdi-content-copy />
            </c-button>
          </div>
          <div class="tf">
            Applied: {{ v.transforms.join(' · ') }}
          </div>
        </c-card>
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 820px; margin: 0 auto; width: 100%; }
.opt { margin-bottom: 6px; color: #6f9f9b; }
.opt .t, .orig span { font-family: 'Courier New', monospace; color: #00d4c8; }
.toggles { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 14px; }
.toggles label { color: #e0f0f0; display: flex; gap: 6px; align-items: center; cursor: pointer; }
.toggles input { accent-color: #00d4c8; }
.row { display: flex; gap: 10px; align-items: flex-end; margin-top: 14px; }
.w { width: 150px; flex: none; }
.pw { display: flex; align-items: center; gap: 12px; }
.pw code { flex: 1; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 8px 10px; color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
.bits { font-size: 12px; font-family: 'Courier New', monospace; white-space: nowrap; }
.tf { margin-top: 8px; color: #6f9f9b; font-size: 12px; }
.orig { margin-top: 10px; color: #6f9f9b; }
</style>
