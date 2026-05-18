<script setup lang="ts">
import { computed, ref } from 'vue';

const text = ref('');
const error = ref('');

// Heuristic tokenizers (no network, no wasm). Tuned to typical English ratios.
function estGpt(s: string): number {
  if (!s) {
    return 0;
  }
  // cl100k_base ≈ ~4 chars/token for English; punctuation/whitespace adds tokens.
  const words = s.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(Math.ceil(s.length / 4), Math.ceil(words * 1.33));
}
function estClaude(s: string): number {
  // Similar to GPT-4 tokenization, marginally more tokens on average.
  return Math.round(estGpt(s) * 1.05);
}
function estLlama(s: string): number {
  // SentencePiece tends to produce slightly more tokens than cl100k.
  return Math.round(estGpt(s) * 1.1);
}

const stats = computed(() => {
  const s = text.value;
  return {
    chars: s.length,
    words: s.trim() ? s.trim().split(/\s+/).filter(Boolean).length : 0,
    lines: s ? s.split(/\n/).length : 0,
    gpt: estGpt(s),
    claude: estClaude(s),
    llama: estLlama(s),
  };
});

const windows = computed(() => [
  { label: 'GPT-3.5 Turbo', max: 16385, tok: stats.value.gpt },
  { label: 'GPT-4o', max: 128000, tok: stats.value.gpt },
  { label: 'Claude 3.x', max: 200000, tok: stats.value.claude },
  { label: 'Llama 3.1', max: 128000, tok: stats.value.llama },
  { label: 'Gemini 1.5 Pro', max: 1000000, tok: stats.value.gpt },
].map((w) => {
  const pct = (w.tok / w.max) * 100;
  return { ...w, pct: Math.min(100, pct), over: w.tok > w.max, near: pct >= 80 && pct <= 100 };
}));

async function pasteClip() {
  error.value = '';
  try {
    text.value = await navigator.clipboard.readText();
  }
  catch (e: any) {
    error.value = `Clipboard read blocked: ${e?.message ?? e}. Paste manually with Ctrl/Cmd+V.`;
  }
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Token counts are estimated locally with heuristics — your text is never sent anywhere.
      Estimates are approximate; exact counts require the provider's tokenizer.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="text" label="Text" multiline :rows="9" placeholder="Paste or type text to count…" />
      <div class="acts">
        <c-button size="small" @click="pasteClip">
          Paste from clipboard
        </c-button>
        <c-button size="small" variant="text" @click="text = ''">
          Clear
        </c-button>
      </div>
      <c-alert v-if="error" type="warning" mt-2>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card mt-4 title="Counts">
      <div class="stats">
        <div class="st">
          <span class="v">{{ stats.chars.toLocaleString() }}</span><span class="l">characters</span>
        </div>
        <div class="st">
          <span class="v">{{ stats.words.toLocaleString() }}</span><span class="l">words</span>
        </div>
        <div class="st">
          <span class="v">{{ stats.lines.toLocaleString() }}</span><span class="l">lines</span>
        </div>
        <div class="st">
          <span class="v">{{ stats.gpt.toLocaleString() }}</span><span class="l">~GPT tokens</span>
        </div>
        <div class="st">
          <span class="v">{{ stats.claude.toLocaleString() }}</span><span class="l">~Claude tokens</span>
        </div>
        <div class="st">
          <span class="v">{{ stats.llama.toLocaleString() }}</span><span class="l">~Llama tokens</span>
        </div>
      </div>
    </c-card>

    <c-card mt-4 title="Context window usage">
      <div v-for="w in windows" :key="w.label" class="wrow">
        <div class="whead">
          <span class="wl">{{ w.label }}</span>
          <span class="wn" :class="{ over: w.over, near: w.near }">
            {{ w.tok.toLocaleString() }} / {{ w.max.toLocaleString() }} ({{ (w.pct).toFixed(1) }}%)
            <span v-if="w.over"> — OVER LIMIT</span>
            <span v-else-if="w.near"> — approaching limit</span>
          </span>
        </div>
        <div class="track">
          <span class="fill" :class="{ over: w.over, near: w.near }" :style="{ width: `${w.pct}%` }" />
        </div>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.acts { display: flex; gap: 10px; margin-top: 10px; }
.stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
.st { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; padding: 12px; text-align: center; }
.st .v { display: block; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 22px; font-weight: 700; }
.st .l { color: #6f9f9b; font-size: 12px; }
.wrow { margin-bottom: 14px; }
.whead { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 5px; }
.wl { color: #e0f0f0; }
.wn { color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; }
.wn.near { color: #f5a623; }
.wn.over { color: #ff5c7c; }
.track { height: 12px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 6px; overflow: hidden; }
.fill { display: block; height: 100%; background: #00d4c8; transition: width 0.2s ease; }
.fill.near { background: #f5a623; }
.fill.over { background: #ff5c7c; }
</style>
