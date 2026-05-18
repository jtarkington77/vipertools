<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const MAX = 10 * 1024 * 1024;
const ROWS_PER_PAGE = 32; // 32 * 16 = 512 bytes/page
const BYTES_PER_ROW = 16;

const bytes = ref<Uint8Array | null>(null);
const fileName = ref('');
const truncated = ref(false);
const error = ref('');
const page = ref(0);
const selStart = ref(-1);
const selEnd = ref(-1);
const search = ref('');
const searchMode = ref<'hex' | 'ascii'>('ascii');
const matches = ref<number[]>([]);
const matchIdx = ref(0);
const pasteInput = ref('');

async function onFile(file: File) {
  error.value = '';
  const ab = await file.arrayBuffer();
  let u = new Uint8Array(ab);
  truncated.value = u.length > MAX;
  if (truncated.value) {
    u = u.subarray(0, MAX);
  }
  bytes.value = u;
  fileName.value = file.name;
  page.value = 0;
  selStart.value = selEnd.value = -1;
  matches.value = [];
}

function useText() {
  error.value = '';
  const t = pasteInput.value.trim();
  if (!t) {
    error.value = 'Paste hex or text first.';
    return;
  }
  const hexOnly = t.replace(/0x/gi, '').replace(/[\s,]/g, '');
  let u: Uint8Array;
  if (/^[0-9a-f]+$/i.test(hexOnly) && hexOnly.length % 2 === 0) {
    u = new Uint8Array(hexOnly.length / 2);
    for (let i = 0; i < u.length; i++) {
      u[i] = Number.parseInt(hexOnly.substr(i * 2, 2), 16);
    }
  }
  else {
    u = new TextEncoder().encode(pasteInput.value);
  }
  bytes.value = u;
  fileName.value = '(pasted input)';
  truncated.value = false;
  page.value = 0;
  selStart.value = selEnd.value = -1;
}

const totalPages = computed(() => (bytes.value ? Math.max(1, Math.ceil(bytes.value.length / (ROWS_PER_PAGE * BYTES_PER_ROW))) : 0));

const entropy = computed(() => {
  const b = bytes.value;
  if (!b || !b.length) {
    return 0;
  }
  const freq = new Array(256).fill(0);
  for (let i = 0; i < b.length; i++) {
    freq[b[i]]++;
  }
  let e = 0;
  for (const f of freq) {
    if (f) {
      const p = f / b.length;
      e -= p * Math.log2(p);
    }
  }
  return Math.round(e * 100) / 100;
});

const rows = computed(() => {
  const b = bytes.value;
  if (!b) {
    return [];
  }
  const base = page.value * ROWS_PER_PAGE * BYTES_PER_ROW;
  const out: { offset: number; cells: { i: number; hex: string; ch: string }[] }[] = [];
  for (let r = 0; r < ROWS_PER_PAGE; r++) {
    const rowOff = base + r * BYTES_PER_ROW;
    if (rowOff >= b.length) {
      break;
    }
    const cells = [];
    for (let c = 0; c < BYTES_PER_ROW; c++) {
      const i = rowOff + c;
      if (i >= b.length) {
        break;
      }
      const v = b[i];
      cells.push({ i, hex: v.toString(16).padStart(2, '0'), ch: v >= 0x20 && v <= 0x7E ? String.fromCharCode(v) : '.' });
    }
    out.push({ offset: rowOff, cells });
  }
  return out;
});

function isSel(i: number) {
  if (selStart.value < 0) {
    return false;
  }
  const a = Math.min(selStart.value, selEnd.value);
  const z = Math.max(selStart.value, selEnd.value);
  return i >= a && i <= z;
}
function clickByte(i: number, ev: MouseEvent) {
  if (ev.shiftKey && selStart.value >= 0) {
    selEnd.value = i;
  }
  else {
    selStart.value = i;
    selEnd.value = i;
  }
}

const selInfo = computed(() => {
  if (selStart.value < 0 || !bytes.value) {
    return null;
  }
  const a = Math.min(selStart.value, selEnd.value);
  const z = Math.max(selStart.value, selEnd.value);
  const slice = bytes.value.subarray(a, z + 1);
  return {
    a,
    z,
    len: slice.length,
    hex: Array.from(slice, x => x.toString(16).padStart(2, '0')).join(' '),
    ascii: Array.from(slice, x => (x >= 0x20 && x <= 0x7E ? String.fromCharCode(x) : '.')).join(''),
  };
});

function runSearch() {
  const b = bytes.value;
  matches.value = [];
  matchIdx.value = 0;
  if (!b || !search.value) {
    return;
  }
  let needle: number[];
  if (searchMode.value === 'hex') {
    const h = search.value.replace(/[\s,0x]/gi, '');
    if (!/^[0-9a-f]+$/i.test(h) || h.length % 2) {
      error.value = 'Invalid hex search pattern.';
      return;
    }
    needle = [];
    for (let i = 0; i < h.length; i += 2) {
      needle.push(Number.parseInt(h.substr(i, 2), 16));
    }
  }
  else {
    needle = Array.from(new TextEncoder().encode(search.value));
  }
  error.value = '';
  for (let i = 0; i + needle.length <= b.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (b[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      matches.value.push(i);
    }
  }
  if (matches.value.length) {
    gotoMatch(0);
  }
}
function gotoMatch(idx: number) {
  matchIdx.value = idx;
  const off = matches.value[idx];
  page.value = Math.floor(off / (ROWS_PER_PAGE * BYTES_PER_ROW));
  selStart.value = off;
  selEnd.value = off;
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Files are read in your browser only. Files larger than 10&nbsp;MB are truncated to the first 10&nbsp;MB.
    </c-alert>

    <c-card>
      <c-file-upload title="Drag &amp; drop a file, or click to select" @file-upload="onFile" />
      <div class="orsep">
        — or paste hex / text —
      </div>
      <c-input-text v-model:value="pasteInput" multiline :rows="3" monospace mb-2 />
      <c-button @click="useText">
        Load pasted input
      </c-button>
      <c-alert v-if="truncated" type="warning" mt-3>
        File exceeds 10&nbsp;MB — showing the first 10&nbsp;MB only.
      </c-alert>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="bytes">
      <c-card mt-3>
        <div class="meta">
          <span>{{ fileName }}</span>
          <span>Size: <b>{{ bytes.length.toLocaleString() }}</b> bytes</span>
          <span>Shannon entropy: <b>{{ entropy }}</b> / 8 bits/byte</span>
        </div>
        <div class="searchbar">
          <c-select v-model:value="searchMode" :options="[{ label: 'ASCII', value: 'ascii' }, { label: 'Hex', value: 'hex' }]" class="sm" />
          <c-input-text v-model:value="search" placeholder="Search pattern…" class="grow" @keyup.enter="runSearch" />
          <c-button @click="runSearch">
            Search
          </c-button>
          <span v-if="matches.length" class="mcount">
            {{ matchIdx + 1 }}/{{ matches.length }}
            <c-button size="small" variant="text" @click="gotoMatch((matchIdx - 1 + matches.length) % matches.length)">‹</c-button>
            <c-button size="small" variant="text" @click="gotoMatch((matchIdx + 1) % matches.length)">›</c-button>
          </span>
        </div>
      </c-card>

      <c-card mt-3>
        <div class="hexgrid">
          <div v-for="row in rows" :key="row.offset" class="hexrow">
            <span class="roff">{{ row.offset.toString(16).padStart(8, '0') }}</span>
            <span class="hcells">
              <span
                v-for="cell in row.cells" :key="cell.i" class="hc"
                :class="{ sel: isSel(cell.i) }" @click="clickByte(cell.i, $event)"
              >{{ cell.hex }}</span>
            </span>
            <span class="acells">
              <span
                v-for="cell in row.cells" :key="cell.i" class="ac"
                :class="{ sel: isSel(cell.i) }" @click="clickByte(cell.i, $event)"
              >{{ cell.ch }}</span>
            </span>
          </div>
        </div>
        <div class="pager">
          <c-button size="small" :disabled="page === 0" @click="page = 0">
            ⏮
          </c-button>
          <c-button size="small" :disabled="page === 0" @click="page--">
            ‹ Prev
          </c-button>
          <span class="pinfo">Page {{ page + 1 }} / {{ totalPages }}</span>
          <c-button size="small" :disabled="page >= totalPages - 1" @click="page++">
            Next ›
          </c-button>
          <c-button size="small" :disabled="page >= totalPages - 1" @click="page = totalPages - 1">
            ⏭
          </c-button>
        </div>
      </c-card>

      <c-card v-if="selInfo" mt-3 title="Selection">
        <div class="meta">
          <span>Range: <b>0x{{ selInfo.a.toString(16) }}</b> – <b>0x{{ selInfo.z.toString(16) }}</b> ({{ selInfo.len }} bytes)</span>
        </div>
        <div class="sel-out">
          <code>{{ selInfo.hex }}</code>
        </div>
        <div class="sel-out">
          <code>{{ selInfo.ascii }}</code>
        </div>
        <div class="acts">
          <c-button size="small" @click="copy(selInfo.hex, { notificationMessage: 'Hex copied' })">
            Copy as hex
          </c-button>
          <c-button size="small" @click="copy(selInfo.ascii, { notificationMessage: 'ASCII copied' })">
            Copy as ASCII
          </c-button>
        </div>
        <div class="hint">
          Click a byte to select; Shift+click to extend the range.
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 980px; margin: 0 auto; width: 100%; }
.orsep { text-align: center; color: #6f9f9b; font-size: 12px; margin: 12px 0; }
.meta { display: flex; flex-wrap: wrap; gap: 18px; color: #6f9f9b; font-size: 13px; }
.meta b { color: #00d4c8; font-family: 'Courier New', monospace; }
.searchbar { display: flex; gap: 10px; align-items: center; margin-top: 12px; flex-wrap: wrap; }
.searchbar .sm { width: 110px; flex: none; }
.searchbar .grow { flex: 1; min-width: 160px; }
.mcount { color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; }
.hexgrid { overflow-x: auto; font-family: 'Courier New', monospace; font-size: 13px; }
.hexrow { display: flex; gap: 16px; white-space: nowrap; line-height: 1.6; }
.roff { color: #6f9f9b; }
.hc { padding: 0 2px; cursor: pointer; color: #00d4c8; }
.hc + .hc { margin-left: 2px; }
.ac { cursor: pointer; color: #e0f0f0; }
.hc.sel, .ac.sel { background: #00d4c8; color: #041a1a; }
.pager { display: flex; align-items: center; gap: 8px; margin-top: 14px; justify-content: center; }
.pinfo { color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 13px; }
.sel-out { margin-top: 8px; }
.sel-out code { display: block; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 8px 10px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; }
.acts { display: flex; gap: 10px; margin-top: 10px; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 8px; }
</style>
