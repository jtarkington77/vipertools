<script setup lang="ts">
import { computed, ref } from 'vue';

const pwd = ref('');

const analysis = computed(() => {
  const p = pwd.value;
  if (!p) {
    return null;
  }
  const len = p.length;
  const lower = /[a-z]/.test(p);
  const upper = /[A-Z]/.test(p);
  const digit = /\d/.test(p);
  const symbol = /[^A-Za-z0-9]/.test(p);
  let pool = 0;
  if (lower) {
    pool += 26;
  }
  if (upper) {
    pool += 26;
  }
  if (digit) {
    pool += 10;
  }
  if (symbol) {
    pool += 33;
  }
  const entropy = Math.round(len * Math.log2(pool || 1));

  const patterns: string[] = [];
  if (/(.)\1{2,}/.test(p)) {
    patterns.push('Repeated characters (aaa, 111)');
  }
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)/i.test(p)) {
    patterns.push('Sequential / keyboard pattern');
  }
  if (/^(password|admin|letmein|welcome|wifi|internet|changeme)/i.test(p)) {
    patterns.push('Common dictionary base word');
  }
  if (/^\d+$/.test(p)) {
    patterns.push('Digits only');
  }
  if (len < 8) {
    patterns.push('Below WPA2 minimum (8 chars)');
  }

  // Offline GPU guess: assume ~10^6 WPA2 PMK guesses/sec (hashcat-ish, conservative).
  const guesses = 2 ** entropy;
  const seconds = guesses / 1e6 / 2;
  const crack = humanTime(seconds);

  let score: 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Excellent';
  if (entropy < 28 || patterns.length) {
    score = 'Very weak';
  }
  else if (entropy < 45) {
    score = 'Weak';
  }
  else if (entropy < 60) {
    score = 'Fair';
  }
  else if (entropy < 80) {
    score = 'Strong';
  }
  else {
    score = 'Excellent';
  }

  const tips: string[] = [];
  if (len < 16) {
    tips.push('Use at least 16 characters — WPA2 PSKs are attacked offline.');
  }
  if (!symbol) {
    tips.push('Add symbols to widen the character pool.');
  }
  if (!(upper && lower && digit)) {
    tips.push('Mix upper, lower and digits.');
  }
  if (patterns.length) {
    tips.push('Remove predictable patterns / dictionary words.');
  }
  if (!tips.length) {
    tips.push('Strong key — prefer a random passphrase manager-generated value.');
  }

  return { len, lower, upper, digit, symbol, entropy, crack, score, patterns, tips };
});

function humanTime(s: number): string {
  if (!isFinite(s)) {
    return 'effectively forever';
  }
  if (s < 1) {
    return 'instantly';
  }
  const u: [number, string][] = [[60, 'seconds'], [60, 'minutes'], [24, 'hours'], [365, 'days'], [100, 'years'], [1e9, 'centuries']];
  let v = s;
  let label = 'seconds';
  for (const [d, l] of u) {
    if (v < d) {
      label = label === 'seconds' ? 'seconds' : label;
      break;
    }
    v /= d;
    label = l;
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString()} ${label}`;
}

const scoreColor = (s?: string) =>
  s === 'Excellent' || s === 'Strong' ? '#1fbf75' : s === 'Fair' ? '#f5a623' : '#ff5c7c';
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      This runs entirely in your browser. The password is never sent anywhere.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="pwd" label="WiFi password / passphrase" placeholder="Type a candidate key…" type="password" clearable />
    </c-card>

    <c-card v-if="analysis" mt-4 :style="{ borderColor: scoreColor(analysis.score) }" class="res">
      <div class="score" :style="{ color: scoreColor(analysis.score) }">
        {{ analysis.score }}
      </div>
      <table class="kv">
        <tbody>
          <tr><td>Length</td><td class="mono">{{ analysis.len }}</td></tr>
          <tr><td>Character set</td><td class="mono">{{ [analysis.lower && 'a-z', analysis.upper && 'A-Z', analysis.digit && '0-9', analysis.symbol && 'sym'].filter(Boolean).join(' + ') || 'none' }}</td></tr>
          <tr><td>Estimated entropy</td><td class="mono">{{ analysis.entropy }} bits</td></tr>
          <tr><td>Offline crack time (≈)</td><td class="mono">{{ analysis.crack }}</td></tr>
        </tbody>
      </table>
      <div v-if="analysis.patterns.length" class="patterns">
        <div class="lbl">
          Weak patterns detected
        </div>
        <ul><li v-for="(p, i) in analysis.patterns" :key="i">{{ p }}</li></ul>
      </div>
      <div class="tips">
        <div class="lbl">
          Suggestions
        </div>
        <ul><li v-for="(t, i) in analysis.tips" :key="i">{{ t }}</li></ul>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 680px; margin: 0 auto; width: 100%; }
.res { border-width: 2px !important; }
.score { font-family: 'Courier New', monospace; font-size: 26px; font-weight: 700; margin-bottom: 12px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 45%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; }
.lbl { color: #00d4c8; font-family: 'Courier New', monospace; margin: 14px 0 4px; }
.patterns li { color: #ff5c7c; }
.tips li { color: #e0f0f0; }
ul { margin: 4px 0; padding-left: 18px; }
</style>
