<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const minLen = ref(4);
const includeUnicode = ref(true);
const showOffset = ref(true);
const filter = ref('');
const error = ref('');
const loading = ref(false);
const fileName = ref('');
const bytes = ref<Uint8Array | null>(null);
const pasteInput = ref('');

function parsePaste(text: string): Uint8Array {
  const t = text.trim();
  // Looks like hex (only hex + whitespace/0x)?
  const hexOnly = t.replace(/0x/gi, '').replace(/[\s,]/g, '');
  if (hexOnly.length > 0 && /^[0-9a-f]+$/i.test(hexOnly) && hexOnly.length % 2 === 0) {
    const out = new Uint8Array(hexOnly.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = Number.parseInt(hexOnly.substr(i * 2, 2), 16);
    }
    return out;
  }
  return new TextEncoder().encode(text);
}

async function onFile(file: File) {
  error.value = '';
  fileName.value = file.name;
  loading.value = true;
  try {
    bytes.value = new Uint8Array(await file.arrayBuffer());
  }
  catch (e: any) {
    error.value = `Could not read file: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}

function useText() {
  error.value = '';
  if (!pasteInput.value.trim()) {
    error.value = 'Paste some hex or text first.';
    return;
  }
  fileName.value = '(pasted input)';
  bytes.value = parsePaste(pasteInput.value);
}

interface Str { offset: number; value: string; kind: 'ascii' | 'utf16' }

const strings = computed<Str[]>(() => {
  const b = bytes.value;
  if (!b) {
    return [];
  }
  const min = Math.max(1, minLen.value);
  const out: Str[] = [];
  // ASCII / printable run
  let start = -1;
  for (let i = 0; i <= b.length; i++) {
    const c = i < b.length ? b[i] : 0;
    const printable = c >= 0x20 && c <= 0x7E;
    if (printable && start < 0) {
      start = i;
    }
    else if (!printable && start >= 0) {
      if (i - start >= min) {
        out.push({ offset: start, value: new TextDecoder('latin1').decode(b.subarray(start, i)), kind: 'ascii' });
      }
      start = -1;
    }
  }
  // UTF-16LE runs (ASCII char followed by 0x00)
  if (includeUnicode.value) {
    let s = -1;
    let buf = '';
    for (let i = 0; i + 1 < b.length; i += 2) {
      const lo = b[i];
      const hi = b[i + 1];
      if (hi === 0 && lo >= 0x20 && lo <= 0x7E) {
        if (s < 0) {
          s = i;
          buf = '';
        }
        buf += String.fromCharCode(lo);
      }
      else if (s >= 0) {
        if (buf.length >= min) {
          out.push({ offset: s, value: buf, kind: 'utf16' });
        }
        s = -1;
      }
    }
  }
  return out.sort((a, z) => a.offset - z.offset);
});

const filtered = computed(() => {
  const q = filter.value.trim().toLowerCase();
  return q ? strings.value.filter(s => s.value.toLowerCase().includes(q)) : strings.value;
});

function copyAll() {
  copy(filtered.value.map(s => s.value).join('\n'), { notificationMessage: `${filtered.value.length} strings copied` });
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Files and pasted data are processed entirely in your browser. Nothing is uploaded.
    </c-alert>

    <c-card>
      <c-file-upload title="Drag &amp; drop a file, or click to select" @file-upload="onFile" />
      <div class="orsep">
        — or paste hex / binary text —
      </div>
      <c-input-text v-model:value="pasteInput" multiline :rows="4" monospace placeholder="deadbeef… or raw text" mb-2 />
      <c-button @click="useText">
        Extract from pasted input
      </c-button>
      <div v-if="fileName" class="fn">
        Source: {{ fileName }} <span v-if="bytes">· {{ bytes.length.toLocaleString() }} bytes</span>
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card mt-3 title="Options">
      <div class="opt">
        Minimum string length: <strong class="t">{{ minLen }}</strong>
      </div>
      <n-slider v-model:value="minLen" :min="4" :max="32" />
      <div class="toggles">
        <n-checkbox v-model:checked="includeUnicode">
          Include UTF-16 strings
        </n-checkbox>
        <n-checkbox v-model:checked="showOffset">
          Show file offset
        </n-checkbox>
      </div>
    </c-card>

    <c-card v-if="bytes" mt-3 :title="`Strings (${filtered.length})`">
      <div class="bar">
        <c-input-text v-model:value="filter" placeholder="Filter strings…" class="grow" />
        <c-button :disabled="!filtered.length" @click="copyAll">
          Copy all
        </c-button>
      </div>
      <div v-if="!filtered.length" class="muted">
        No strings match.
      </div>
      <div v-for="(s, i) in filtered" :key="i" class="srow">
        <span v-if="showOffset" class="off">0x{{ s.offset.toString(16).padStart(8, '0') }}</span>
        <span class="kind" :class="s.kind">{{ s.kind }}</span>
        <code class="val">{{ s.value }}</code>
        <c-button size="small" variant="text" circle title="Copy" @click="copy(s.value, { notificationMessage: 'String copied' })">
          <icon-mdi-content-copy />
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 920px; margin: 0 auto; width: 100%; }
.orsep { text-align: center; color: #6f9f9b; font-size: 12px; margin: 12px 0; }
.fn { margin-top: 10px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; }
.opt { color: #6f9f9b; margin-bottom: 6px; }
.opt .t { color: #00d4c8; font-family: 'Courier New', monospace; }
.toggles { display: flex; gap: 18px; margin-top: 12px; flex-wrap: wrap; }
.bar { display: flex; gap: 10px; margin-bottom: 12px; }
.grow { flex: 1; }
.muted { color: #6f9f9b; }
.srow { display: flex; align-items: center; gap: 10px; padding: 5px 0; border-bottom: 1px solid #082b2b; }
.off { color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; flex: none; width: 92px; }
.kind { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; border: 1px solid #0a3a3a; border-radius: 999px; padding: 1px 7px; flex: none; }
.kind.ascii { color: #00d4c8; }
.kind.utf16 { color: #9b8cff; }
.val { flex: 1; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; word-break: break-all; }
</style>
