<script setup lang="ts">
import { computed, ref } from 'vue';
import QRCode from 'qrcode';
import JSZip from 'jszip';

const input = ref('');
const size = ref('256');
const ecLevel = ref<'L' | 'M' | 'Q' | 'H'>('M');
const fg = ref('#000000');
const bg = ref('#ffffff');
const error = ref('');
const busy = ref(false);
const previews = ref<{ value: string; url: string }[]>([]);

const ecOpts = ['L', 'M', 'Q', 'H'].map(v => ({ label: `${v} (${({ L: '7%', M: '15%', Q: '25%', H: '30%' } as any)[v]})`, value: v }));

const values = computed(() => input.value
  .split(/\r?\n/)
  .map(l => l.split(',')[0].trim()) // CSV: take first column
  .filter(Boolean)
  .slice(0, 50));

async function makeUrl(v: string): Promise<string> {
  return QRCode.toDataURL(v, {
    width: Math.min(1024, Math.max(64, Number(size.value) || 256)),
    margin: 2,
    errorCorrectionLevel: ecLevel.value,
    color: { dark: fg.value, light: bg.value },
  });
}

async function generate() {
  error.value = '';
  previews.value = [];
  if (!values.value.length) {
    error.value = 'Enter at least one value (one per line; CSV uses the first column).';
    return;
  }
  if (input.value.split(/\r?\n/).filter(l => l.trim()).length > 50) {
    error.value = 'Maximum 50 QR codes — only the first 50 values are used.';
  }
  busy.value = true;
  try {
    const out: { value: string; url: string }[] = [];
    for (const v of values.value) {
      out.push({ value: v, url: await makeUrl(v) });
    }
    previews.value = out;
  }
  catch (e: any) {
    error.value = `Generation failed: ${e?.message ?? e}`;
  }
  finally {
    busy.value = false;
  }
}

function safeName(v: string, i: number) {
  return `${String(i + 1).padStart(3, '0')}_${v.replace(/[^\w.-]+/g, '_').slice(0, 40) || 'qr'}.png`;
}

async function downloadZip() {
  if (!previews.value.length) {
    return;
  }
  busy.value = true;
  try {
    const zip = new JSZip();
    previews.value.forEach((p, i) => {
      zip.file(safeName(p.value, i), p.url.split(',')[1], { base64: true });
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'qr-codes.zip';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  catch (e: any) {
    error.value = `ZIP failed: ${e?.message ?? e}`;
  }
  finally {
    busy.value = false;
  }
}

async function downloadSheet() {
  if (!previews.value.length) {
    return;
  }
  busy.value = true;
  try {
    const cols = 4;
    const cell = 220;
    const rows = Math.ceil(previews.value.length / cols);
    const c = document.createElement('canvas');
    c.width = cols * cell;
    c.height = rows * (cell + 26);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#000';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < previews.value.length; i++) {
      const img = new Image();
      // eslint-disable-next-line no-await-in-loop
      await new Promise<void>((res) => { img.onload = () => res(); img.src = previews.value[i].url; });
      const x = (i % cols) * cell;
      const y = Math.floor(i / cols) * (cell + 26);
      ctx.drawImage(img, x + 10, y + 6, cell - 20, cell - 20);
      ctx.fillText(previews.value[i].value.slice(0, 26), x + cell / 2, y + cell + 2);
    }
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'qr-sheet.png';
    a.click();
  }
  catch (e: any) {
    error.value = `Sheet failed: ${e?.message ?? e}`;
  }
  finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      QR codes are generated entirely in your browser. (PDF export is provided as a printable PNG contact sheet — no PDF library is bundled.)
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Values (one per line, or CSV — first column used; max 50)" multiline :rows="7" monospace />
      <div class="grid">
        <c-input-text v-model:value="size" label="Size (px)" />
        <c-select v-model:value="ecLevel" :options="ecOpts" label="Error correction" />
        <div class="cp">
          <span class="lbl">Foreground</span><n-color-picker v-model:value="fg" :show-alpha="false" :modes="['hex']" size="small" />
        </div>
        <div class="cp">
          <span class="lbl">Background</span><n-color-picker v-model:value="bg" :show-alpha="false" :modes="['hex']" size="small" />
        </div>
      </div>
      <div class="acts">
        <c-button size="small" :disabled="busy" @click="generate">
          {{ busy ? 'Working…' : 'Generate' }}
        </c-button>
        <c-button size="small" :disabled="busy || !previews.length" @click="downloadZip">
          Download ZIP
        </c-button>
        <c-button size="small" :disabled="busy || !previews.length" @click="downloadSheet">
          Download PNG sheet
        </c-button>
      </div>
      <c-alert v-if="error" type="warning" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="previews.length" mt-3 :title="`${previews.length} QR code(s)`">
      <div class="codegrid">
        <div v-for="(p, i) in previews" :key="i" class="cell">
          <img :src="p.url" :alt="p.value">
          <div class="cv">
            {{ p.value }}
          </div>
        </div>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1000px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; margin-top: 12px; align-items: end; }
.cp { display: flex; flex-direction: column; gap: 4px; }
.cp .lbl { color: #6f9f9b; font-size: 13px; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.codegrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.cell { background: #fff; border-radius: 6px; padding: 10px; text-align: center; }
.cell img { max-width: 100%; height: auto; image-rendering: pixelated; }
.cell .cv { color: #041a1a; font-family: 'Courier New', monospace; font-size: 12px; margin-top: 6px; word-break: break-all; }
</style>
