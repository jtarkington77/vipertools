<script setup lang="ts">
import { computed, ref } from 'vue';

const input = ref('');

const a = computed(() => {
  const p = input.value;
  if (!p) {
    return null;
  }
  const lower = /[a-z]/.test(p);
  const upper = /[A-Z]/.test(p);
  const num = /\d/.test(p);
  const sym = /[^a-z0-9]/i.test(p);
  let pool = 0;
  if (lower) {
    pool += 26;
  }
  if (upper) {
    pool += 26;
  }
  if (num) {
    pool += 10;
  }
  if (sym) {
    pool += 33;
  }
  const bits = p.length * Math.log2(pool || 1);
  const guesses = 2 ** bits;

  const speeds = [
    { label: 'Online (1K/s)', s: 1e3 },
    { label: 'Fast online (1M/s)', s: 1e6 },
    { label: 'Offline GPU (1B/s)', s: 1e9 },
    { label: 'Cluster (1T/s)', s: 1e12 },
  ].map(x => ({ label: x.label, time: human(guesses / 2 / x.s) }));

  const patterns: string[] = [];
  if (/(.)\1{2,}/.test(p)) {
    patterns.push('Repeated characters');
  }
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|wer|asd|zxc)/i.test(p)) {
    patterns.push('Sequential / keyboard walk');
  }
  if (/^(password|admin|qwerty|letmein|welcome|monkey|dragon|iloveyou|123456)/i.test(p)) {
    patterns.push('Common dictionary word');
  }
  if (/^\d+$/.test(p)) {
    patterns.push('Digits only');
  }
  if (/^[a-z]+$/.test(p)) {
    patterns.push('Lowercase letters only');
  }

  const tips: string[] = [];
  if (p.length < 16) {
    tips.push('Increase length to 16+ — length adds the most entropy.');
  }
  if (!sym) {
    tips.push('Add symbols to widen the character pool (+33).');
  }
  if (!(upper && lower && num)) {
    tips.push('Mix upper, lower and digits.');
  }
  if (patterns.length) {
    tips.push('Remove predictable patterns / dictionary words.');
  }
  if (!tips.length) {
    tips.push('Strong — prefer a manager-generated random value.');
  }

  return { len: p.length, pool, bits: Math.round(bits), speeds, patterns, tips, lower, upper, num, sym };
});

function human(s: number): string {
  if (!isFinite(s)) {
    return 'forever';
  }
  if (s < 1) {
    return 'instant';
  }
  const u: [number, string][] = [[60, 's'], [60, 'min'], [24, 'h'], [365, 'd'], [1000, 'yr']];
  let v = s;
  let l = 's';
  for (const [d, lab] of u) {
    if (v < d) {
      break;
    }
    v /= d;
    l = lab;
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString()} ${l}`;
}

const meter = computed(() => {
  const b = a.value?.bits ?? 0;
  const pct = Math.min(100, (b / 128) * 100);
  const color = b < 40 ? '#ff5c7c' : b < 60 ? '#f5a623' : '#1fbf75';
  return { pct, color };
});
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text v-model:value="input" label="Text / password" placeholder="Type something to analyze…" />
    </c-card>

    <template v-if="a">
      <c-card mt-4 title="Entropy">
        <div class="bar"><div class="fill" :style="{ width: `${meter.pct}%`, background: meter.color }" /></div>
        <div class="bignum" :style="{ color: meter.color }">
          {{ a.bits }} bits
        </div>
        <table class="kv">
          <tbody>
            <tr><td>Length</td><td class="mono">{{ a.len }}</td></tr>
            <tr><td>Character set size</td><td class="mono">{{ a.pool }} ({{ [a.lower && 'a-z', a.upper && 'A-Z', a.num && '0-9', a.sym && 'symbols'].filter(Boolean).join(', ') }})</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card mt-4 title="Estimated brute-force time">
        <table class="kv">
          <tbody>
            <tr v-for="s in a.speeds" :key="s.label"><td>{{ s.label }}</td><td class="mono">{{ s.time }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card v-if="a.patterns.length" mt-4 title="Weak patterns">
        <ul class="bad"><li v-for="(p, i) in a.patterns" :key="i">{{ p }}</li></ul>
      </c-card>

      <c-card mt-4 title="Suggestions">
        <ul class="tips"><li v-for="(t, i) in a.tips" :key="i">{{ t }}</li></ul>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 720px; margin: 0 auto; width: 100%; }
.bar { height: 14px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 7px; overflow: hidden; }
.fill { height: 100%; transition: width 0.3s ease; }
.bignum { font-family: 'Courier New', monospace; font-size: 26px; font-weight: 700; margin: 12px 0; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 45%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.bad li { color: #ff5c7c; }
.tips li { color: #e0f0f0; }
ul { margin: 0; padding-left: 18px; line-height: 1.6; }
</style>
