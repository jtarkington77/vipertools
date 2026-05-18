<script setup lang="ts">
import { computed, ref } from 'vue';
import markdownit from 'markdown-it';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const md = markdownit({ html: false, linkify: true, breaks: true });

const input = ref('');
const outFormat = ref<'markdown' | 'text' | 'html' | 'json' | 'csv'>('markdown');
const stripArtifacts = ref(true);

const ARTIFACT_RE = [
  /^\s*(certainly|sure|of course|absolutely|great question|i'd be happy to|happy to help|no problem)[!,.]?\s*/i,
  /^\s*(here(?:'s| is) (?:the|your|a)[^:\n]*:)\s*/i,
  /\n+\s*(i hope this helps|let me know if you (?:need|have)|feel free to ask|hope that helps)[^.\n]*\.?\s*$/i,
  /\n+\s*(as an ai language model|please note that|it'?s (?:important|worth) (?:to note|noting) that)[^.\n]*\.?\s*/ig,
  /\n+\s*(in (?:summary|conclusion|short),)/ig,
];

function cleanup(s: string): string {
  let t = s;
  if (stripArtifacts.value) {
    for (const re of ARTIFACT_RE) {
      t = t.replace(re, (m, ...g) => (re.flags.includes('g') ? (typeof g[0] === 'string' && /summary|conclusion/i.test(g[0]) ? '\n\n' : '') : ''));
    }
    t = t.replace(/\n{3,}/g, '\n\n');
  }
  return t.trim();
}

const cleaned = computed(() => cleanup(input.value));

const detected = computed(() => {
  const t = cleaned.value;
  if (!t) {
    return 'empty';
  }
  const trimmed = t.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      JSON.parse(trimmed);
      return 'json';
    }
    catch { /* not json */ }
  }
  if (/```[\s\S]*```/.test(t)) {
    return 'mixed (markdown + code)';
  }
  if (/^\s*\|.+\|\s*$/m.test(t) && /^\s*\|[\s:-]+\|\s*$/m.test(t)) {
    return 'table';
  }
  if (/^\s*([-*+]|\d+\.)\s+/m.test(t)) {
    return 'list';
  }
  if (/(^#{1,6}\s|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/m.test(t)) {
    return 'markdown';
  }
  return 'plain text';
});

function mdTableToRows(t: string): string[][] {
  const lines = t.split('\n').filter(l => /\|/.test(l));
  return lines
    .filter(l => !/^\s*\|?[\s:-]+\|[\s:|-]*$/.test(l))
    .map(l => l.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(c => c.trim()));
}

const output = computed(() => {
  const t = cleaned.value;
  if (!t) {
    return '';
  }
  switch (outFormat.value) {
    case 'text':
      return t
        .replace(/```[\w-]*\n?/g, '').replace(/`/g, '')
        .replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\s*[-*+]\s+/gm, '• ').trim();
    case 'html':
      return md.render(t);
    case 'json':
      try {
        return JSON.stringify(JSON.parse(t.trim()), null, 2);
      }
      catch (e: any) {
        return `// Not valid JSON: ${e?.message ?? e}\n${t}`;
      }
    case 'csv': {
      const rows = mdTableToRows(t);
      if (!rows.length) {
        return '(no table detected)';
      }
      return rows.map(r => r.map(c => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n');
    }
    default: // markdown (normalised)
      return t;
  }
});

const renderedHtml = computed(() => md.render(cleaned.value || ''));
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      All formatting happens in your browser. Nothing is sent anywhere.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Raw AI output" multiline :rows="9" monospace placeholder="Paste raw model output…" />
      <div class="bar">
        <span class="det">Detected: <b>{{ detected }}</b></span>
        <c-select
          v-model:value="outFormat" class="w"
          :options="[{ label: 'Clean Markdown', value: 'markdown' }, { label: 'Plain text', value: 'text' }, { label: 'HTML', value: 'html' }, { label: 'JSON', value: 'json' }, { label: 'CSV (if table)', value: 'csv' }]"
        />
        <n-checkbox v-model:checked="stripArtifacts">
          Strip AI filler/disclaimers
        </n-checkbox>
      </div>
    </c-card>

    <div v-if="input.trim()" class="grid2">
      <c-card title="Before (raw)">
        <pre class="box">{{ input }}</pre>
      </c-card>
      <c-card :title="`After (${outFormat})`">
        <div v-if="outFormat === 'html'" class="box rendered" v-html="renderedHtml" />
        <pre v-else class="box">{{ output }}</pre>
        <c-button size="small" mt-2 @click="copy(output, { notificationMessage: 'Formatted output copied' })">
          Copy formatted
        </c-button>
      </c-card>
    </div>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1180px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
.det { color: #6f9f9b; font-size: 13px; font-family: 'Courier New', monospace; }
.det b { color: #00d4c8; }
.bar .w { width: 180px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 18px; }
@media (max-width: 920px) { .grid2 { grid-template-columns: 1fr; } }
.box { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-word; max-height: 60vh; overflow: auto; margin: 0; }
.rendered { color: #e0f0f0; font-family: inherit; }
.rendered :deep(code) { background: #041a1a; color: #00d4c8; padding: 1px 4px; border-radius: 3px; }
.rendered :deep(pre) { background: #041a1a; padding: 10px; border-radius: 4px; overflow: auto; }
.rendered :deep(a) { color: #00d4c8; }
.rendered :deep(table) { border-collapse: collapse; }
.rendered :deep(td), .rendered :deep(th) { border: 1px solid #0a3a3a; padding: 5px 8px; }
</style>
