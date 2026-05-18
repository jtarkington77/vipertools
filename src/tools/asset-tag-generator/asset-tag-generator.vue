<script setup lang="ts">
import { computed, ref } from 'vue';
import QRCode from 'qrcode';
import bwipjs from 'bwip-js/browser';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const prefix = ref('ASSET-');
const start = ref('1');
const quantity = ref('20');
const pad = ref('4');
const format = ref<'qr' | 'barcode' | 'text'>('qr');
const error = ref('');

const fmtOpts = [
  { label: 'QR codes', value: 'qr' },
  { label: 'Barcodes (Code 128)', value: 'barcode' },
  { label: 'Text list', value: 'text' },
];

const tags = computed(() => {
  error.value = '';
  const s = Number.parseInt(start.value, 10);
  const q = Math.min(100, Math.max(1, Number.parseInt(quantity.value, 10) || 1));
  const p = Math.max(0, Number.parseInt(pad.value, 10) || 0);
  if (Number.isNaN(s)) {
    error.value = 'Start number must be a valid integer.';
    return [];
  }
  const out: string[] = [];
  for (let i = 0; i < q; i++) {
    out.push(`${prefix.value}${String(s + i).padStart(p, '0')}`);
  }
  return out;
});

async function renderTag(value: string): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  if (format.value === 'qr') {
    await QRCode.toCanvas(canvas, value, { width: 220, margin: 1, color: { dark: '#000000', light: '#ffffff' } });
  }
  else {
    bwipjs.toCanvas(canvas, { bcid: 'code128', text: value, scale: 2, height: 14, includetext: true, textxalign: 'center' });
  }
  return canvas;
}

async function buildSheet(): Promise<HTMLCanvasElement> {
  const cols = format.value === 'qr' ? 4 : 3;
  const cellW = format.value === 'qr' ? 240 : 320;
  const cellH = format.value === 'qr' ? 270 : 130;
  const rows = Math.ceil(tags.value.length / cols);
  const sheet = document.createElement('canvas');
  sheet.width = cols * cellW;
  sheet.height = rows * cellH + 20;
  const ctx = sheet.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#000000';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < tags.value.length; i++) {
    const c = await renderTag(tags.value[i]);
    const x = (i % cols) * cellW;
    const y = Math.floor(i / cols) * cellH + 10;
    const iw = format.value === 'qr' ? 200 : 280;
    const ih = format.value === 'qr' ? 200 : 90;
    ctx.drawImage(c, x + (cellW - iw) / 2, y, iw, ih);
    if (format.value === 'qr') {
      ctx.fillText(tags.value[i], x + cellW / 2, y + ih + 22);
    }
  }
  return sheet;
}

const busy = ref(false);
async function downloadPng() {
  busy.value = true;
  try {
    const sheet = await buildSheet();
    const a = document.createElement('a');
    a.href = sheet.toDataURL('image/png');
    a.download = 'asset-tags.png';
    a.click();
  }
  catch (e: any) {
    error.value = `Render failed: ${e?.message ?? e}`;
  }
  finally {
    busy.value = false;
  }
}

async function downloadSvg() {
  // SVG sheet of QR codes (vector). Barcodes/text fall back to a simple text SVG.
  busy.value = true;
  try {
    const parts: string[] = [];
    let y = 0;
    for (const t of tags.value) {
      if (format.value === 'qr') {
        const svg = await QRCode.toString(t, { type: 'svg', margin: 1 });
        const inner = svg.replace(/<\?xml.*?\?>/, '').replace(/<svg[^>]*>/, '').replace('</svg>', '');
        parts.push(`<g transform="translate(0,${y})"><svg width="120" height="120" viewBox="0 0 25 25">${inner}</svg><text x="130" y="60" font-family="monospace" font-size="14">${t}</text></g>`);
      }
      else {
        parts.push(`<text x="0" y="${y + 16}" font-family="monospace" font-size="14">${t}</text>`);
      }
      y += format.value === 'qr' ? 130 : 24;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${y + 20}">${parts.join('')}</svg>`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    a.download = 'asset-tags.svg';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  catch (e: any) {
    error.value = `SVG export failed: ${e?.message ?? e}`;
  }
  finally {
    busy.value = false;
  }
}

function downloadCsv() {
  const csv = `asset_tag\n${tags.value.join('\n')}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'asset-tags.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

// preview a handful
const previewCanvases = ref<{ value: string; url: string }[]>([]);
async function refreshPreview() {
  if (format.value === 'text') {
    previewCanvases.value = [];
    return;
  }
  const out: { value: string; url: string }[] = [];
  for (const t of tags.value.slice(0, 8)) {
    const c = await renderTag(t);
    out.push({ value: t, url: c.toDataURL() });
  }
  previewCanvases.value = out;
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Tags are generated and rendered entirely in your browser.
    </c-alert>

    <c-card>
      <div class="grid">
        <c-input-text v-model:value="prefix" label="Prefix" placeholder="ASSET-" />
        <c-input-text v-model:value="start" label="Start number" />
        <c-input-text v-model:value="quantity" label="Quantity (1-100)" />
        <c-input-text v-model:value="pad" label="Zero padding" />
        <c-select v-model:value="format" :options="fmtOpts" label="Output" />
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
      <div class="acts">
        <c-button size="small" :disabled="busy || format === 'text'" @click="refreshPreview">
          Preview
        </c-button>
        <c-button size="small" :disabled="busy || format === 'text'" @click="downloadPng">
          Download PNG sheet
        </c-button>
        <c-button size="small" :disabled="busy" @click="downloadSvg">
          Download SVG
        </c-button>
        <c-button size="small" @click="downloadCsv">
          Download CSV
        </c-button>
        <c-button size="small" @click="copy(tags.join('\n'), { notificationMessage: 'Tags copied' })">
          Copy list
        </c-button>
      </div>
    </c-card>

    <c-card mt-3 :title="`Preview (${tags.length} tag(s))`">
      <div v-if="format === 'text'" class="textprev">
        <pre>{{ tags.slice(0, 50).join('\n') }}{{ tags.length > 50 ? `\n… +${tags.length - 50} more` : '' }}</pre>
      </div>
      <div v-else class="codegrid">
        <div v-for="(p, i) in previewCanvases" :key="i" class="cell">
          <img :src="p.url" :alt="p.value">
          <div class="cv">
            {{ p.value }}
          </div>
        </div>
        <div v-if="!previewCanvases.length" class="muted">
          Click “Preview” to render the first 8 tags.
        </div>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 980px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.textprev pre { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; max-height: 360px; overflow: auto; margin: 0; }
.codegrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.cell { background: #fff; border-radius: 6px; padding: 10px; text-align: center; }
.cell img { max-width: 100%; height: auto; }
.cell .cv { color: #041a1a; font-family: 'Courier New', monospace; font-size: 12px; margin-top: 6px; word-break: break-all; }
.muted { color: #6f9f9b; }
</style>
