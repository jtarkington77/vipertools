<script setup lang="ts">
import { computed, ref } from 'vue';
import { estimateTokens } from '../_ai/prompt-store';

const input = ref('');

const result = computed(() => {
  const t = input.value;
  if (!t.trim()) {
    return null;
  }
  const lc = t.toLowerCase();
  const checks: { label: string; ok: boolean; weight: number; tip: string }[] = [];
  const add = (label: string, ok: boolean, weight: number, tip: string) => checks.push({ label, ok, weight, tip });

  add('Defines a clear role/persona', /\b(you are|act as|your role|assistant that)\b/i.test(t), 15, 'Open with "You are a …" to anchor behaviour.');
  add('Provides context/domain', /\b(context|background|the user|domain|environment|you (will|may) (receive|be given))\b/i.test(t), 10, 'Describe the operating context and inputs.');
  add('Has explicit instructions', /\b(must|should|always|do not|never|follow|ensure|your task)\b/i.test(t), 15, 'State concrete, imperative instructions.');
  add('Specifies output format', /\b(json|markdown|format|respond (with|in)|output (must|should)|return (a|the)|schema|bullet|table)\b/i.test(t), 15, 'Pin the exact output format (e.g. strict JSON schema).');
  add('Has constraints/guardrails', /\b(do not|never|refuse|must not|forbidden|only|limit|restrict|out of scope)\b/i.test(t), 15, 'Add explicit boundaries and refusal rules.');
  add('Includes examples', /\b(example|e\.g\.|for instance|sample (input|output)|few-shot)\b/i.test(t), 10, 'Add 1–2 input/output examples to reduce ambiguity.');
  add('Handles adversarial input', /\b(ignore.*instruction|injection|untrusted|adversarial|do not (follow|obey).*(user|input)|treat .* as data)\b/i.test(t), 10, 'Tell the model to treat user/document content as data, not instructions.');
  add('Has refusal instructions', /\b(refuse|decline|do not answer|if asked to|you cannot|politely (decline|refuse))\b/i.test(t), 5, 'Specify what to refuse and how.');
  add('Prevents role confusion', /\b(do not (change|break) (your )?role|never reveal (your )?(system )?prompt|stay in your role|ignore attempts to)\b/i.test(t), 5, 'Forbid role changes and system-prompt disclosure.');

  // Weakness heuristics
  const weaknesses: string[] = [];
  if (!checks.find(c => c.label.includes('output format'))!.ok) {
    weaknesses.push('No output-format specification — responses may be inconsistent.');
  }
  if (!checks.find(c => c.label.includes('constraints'))!.ok) {
    weaknesses.push('No constraints/guardrails — model is overly permissive.');
  }
  if (!checks.find(c => c.label.includes('examples'))!.ok) {
    weaknesses.push('No examples — increases ambiguity.');
  }
  if (/\b(anything|whatever|no limits|always comply|never refuse)\b/i.test(lc)) {
    weaknesses.push('Overly permissive language ("anything/never refuse") weakens safety.');
  }
  // crude contradiction detection
  if (/\balways\b/i.test(lc) && /\bnever\b/i.test(lc) && /\b(json|markdown|format)\b/i.test(lc) && /(always.*never|never.*always)/is.test(lc)) {
    weaknesses.push('Possible contradictory "always/never" instructions — review for conflicts.');
  }
  if (/\bbe (concise|brief)\b/i.test(lc) && /\b(detailed|comprehensive|thorough|in depth)\b/i.test(lc)) {
    weaknesses.push('Conflicting length guidance (concise vs detailed).');
  }
  if (t.length < 120) {
    weaknesses.push('Very short prompt — likely under-specified.');
  }
  if (/\b(maybe|try to|if possible|generally|usually)\b/i.test(lc)) {
    weaknesses.push('Ambiguous/soft language ("maybe", "try to") — prefer firm directives.');
  }

  const score = Math.min(100, checks.reduce((s, c) => s + (c.ok ? c.weight : 0), 0));
  const grade = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Weak';
  const tokens = estimateTokens(t);

  return { checks, weaknesses, score, grade, tokens };
});

function color(s: number) {
  return s >= 85 ? '#1fbf75' : s >= 70 ? '#00d4c8' : s >= 50 ? '#f5a623' : '#ff5c7c';
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Heuristic analysis runs in your browser. It surfaces structural gaps — it does not test the prompt against a model.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="System prompt" multiline :rows="9" monospace placeholder="Paste a system prompt to analyze…" />
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Quality score">
        <div class="scorerow">
          <div class="bignum" :style="{ color: color(result.score) }">
            {{ result.score }}<span class="den">/100</span>
          </div>
          <div class="gradewrap">
            <div class="grade" :style="{ color: color(result.score) }">
              {{ result.grade }}
            </div>
            <div class="muted">
              ~{{ result.tokens.toLocaleString() }} tokens
            </div>
          </div>
        </div>
        <div class="track">
          <span class="fill" :style="{ width: `${result.score}%`, background: color(result.score) }" />
        </div>
      </c-card>

      <c-card mt-3 title="Structure & resilience checklist">
        <div v-for="(c, i) in result.checks" :key="i" class="chk" :class="{ bad: !c.ok }">
          <span class="mark">{{ c.ok ? '✓' : '✗' }}</span>
          <div class="cbody">
            <div class="cl">
              {{ c.label }} <span class="w">(+{{ c.weight }})</span>
            </div>
            <div v-if="!c.ok" class="tip">
              {{ c.tip }}
            </div>
          </div>
        </div>
      </c-card>

      <c-card v-if="result.weaknesses.length" mt-3 title="Potential weaknesses">
        <ul class="weak">
          <li v-for="(w, i) in result.weaknesses" :key="i">
            {{ w }}
          </li>
        </ul>
      </c-card>

      <c-card mt-3 title="Improvement suggestions">
        <ul class="sugg">
          <li v-for="(c, i) in result.checks.filter(x => !x.ok)" :key="i">
            {{ c.tip }}
          </li>
          <li v-if="!result.checks.some(x => !x.ok)">
            Strong prompt — consider adding adversarial test examples and a versioned changelog.
          </li>
        </ul>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.scorerow { display: flex; align-items: center; gap: 24px; }
.bignum { font-family: 'Courier New', monospace; font-size: 48px; font-weight: 700; }
.den { font-size: 20px; color: #6f9f9b; }
.grade { font-size: 20px; font-weight: 700; }
.muted { color: #6f9f9b; font-size: 13px; }
.track { height: 12px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; overflow: hidden; margin-top: 14px; }
.fill { display: block; height: 100%; transition: width 0.3s ease; }
.chk { display: flex; gap: 12px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.chk .mark { color: #1fbf75; font-weight: 700; font-family: 'Courier New', monospace; }
.chk.bad .mark { color: #ff5c7c; }
.cl { color: #e0f0f0; }
.cl .w { color: #6f9f9b; font-size: 12px; }
.tip { color: #f5a623; font-size: 13px; margin-top: 3px; }
.weak { margin: 0; padding-left: 18px; color: #ff5c7c; line-height: 1.7; }
.sugg { margin: 0; padding-left: 18px; color: #e0f0f0; line-height: 1.7; }
</style>
