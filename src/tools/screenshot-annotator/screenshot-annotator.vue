<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';

type Tool = 'arrow' | 'rect' | 'text' | 'highlight' | 'blur';
interface Op {
  tool: Tool
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  text?: string
}

const canvasRef = ref<HTMLCanvasElement | null>(null);
const tool = ref<Tool>('arrow');
const color = ref('#ff3b3b');
const textValue = ref('Label');
const ops = ref<Op[]>([]);
const redoStack = ref<Op[]>([]);
const error = ref('');
const hasImage = ref(false);

let img: HTMLImageElement | null = null;
let drag: { x: number; y: number } | null = null;

const toolOpts = [
  { label: 'Arrow', value: 'arrow' },
  { label: 'Box', value: 'rect' },
  { label: 'Text', value: 'text' },
  { label: 'Highlight', value: 'highlight' },
  { label: 'Blur / redact', value: 'blur' },
];

async function onFile(file: File) {
  error.value = '';
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
    error.value = 'Please upload a PNG, JPG or WebP image.';
    return;
  }
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = async () => {
    img = im;
    hasImage.value = true;
    ops.value = [];
    redoStack.value = [];
    await nextTick();
    const c = canvasRef.value!;
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    render();
    URL.revokeObjectURL(url);
  };
  im.onerror = () => {
    error.value = 'Could not load that image.';
    URL.revokeObjectURL(url);
  };
  im.src = url;
}

function arrow(ctx: CanvasRenderingContext2D, o: Op) {
  const headlen = Math.max(12, Math.hypot(o.x2 - o.x1, o.y2 - o.y1) * 0.12);
  const ang = Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
  ctx.strokeStyle = o.color;
  ctx.fillStyle = o.color;
  ctx.lineWidth = Math.max(2, (canvasRef.value!.width / 400));
  ctx.beginPath();
  ctx.moveTo(o.x1, o.y1);
  ctx.lineTo(o.x2, o.y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(o.x2, o.y2);
  ctx.lineTo(o.x2 - headlen * Math.cos(ang - Math.PI / 6), o.y2 - headlen * Math.sin(ang - Math.PI / 6));
  ctx.lineTo(o.x2 - headlen * Math.cos(ang + Math.PI / 6), o.y2 - headlen * Math.sin(ang + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function pixelate(ctx: CanvasRenderingContext2D, o: Op) {
  const x = Math.min(o.x1, o.x2);
  const y = Math.min(o.y1, o.y2);
  const w = Math.abs(o.x2 - o.x1);
  const h = Math.abs(o.y2 - o.y1);
  if (w < 2 || h < 2) {
    return;
  }
  const tmp = document.createElement('canvas');
  const sw = Math.max(1, Math.floor(w / 14));
  const sh = Math.max(1, Math.floor(h / 14));
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d')!;
  tctx.drawImage(canvasRef.value!, x, y, w, h, 0, 0, sw, sh);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tmp, 0, 0, sw, sh, x, y, w, h);
  ctx.imageSmoothingEnabled = true;
}

function render() {
  const c = canvasRef.value;
  if (!c || !img) {
    return;
  }
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  for (const o of ops.value) {
    const x = Math.min(o.x1, o.x2);
    const y = Math.min(o.y1, o.y2);
    const w = Math.abs(o.x2 - o.x1);
    const h = Math.abs(o.y2 - o.y1);
    if (o.tool === 'arrow') {
      arrow(ctx, o);
    }
    else if (o.tool === 'rect') {
      ctx.strokeStyle = o.color;
      ctx.lineWidth = Math.max(2, c.width / 400);
      ctx.strokeRect(x, y, w, h);
    }
    else if (o.tool === 'highlight') {
      ctx.fillStyle = o.color;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
    else if (o.tool === 'blur') {
      pixelate(ctx, o);
    }
    else if (o.tool === 'text') {
      const fs = Math.max(16, c.width / 45);
      ctx.font = `bold ${fs}px sans-serif`;
      ctx.fillStyle = o.color;
      ctx.textBaseline = 'top';
      ctx.fillText(o.text ?? '', o.x1, o.y1);
    }
  }
}

function pos(e: MouseEvent) {
  const c = canvasRef.value!;
  const r = c.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
}
function down(e: MouseEvent) {
  if (!img) {
    return;
  }
  const p = pos(e);
  if (tool.value === 'text') {
    ops.value.push({ tool: 'text', x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: color.value, text: textValue.value || 'Label' });
    redoStack.value = [];
    render();
    return;
  }
  drag = p;
}
function move(e: MouseEvent) {
  if (!drag || !img) {
    return;
  }
  const p = pos(e);
  render();
  const ctx = canvasRef.value!.getContext('2d')!;
  const prev: Op = { tool: tool.value, x1: drag.x, y1: drag.y, x2: p.x, y2: p.y, color: color.value };
  // live preview (skip blur preview for perf)
  if (prev.tool !== 'blur') {
    ops.value.push(prev);
    render();
    ops.value.pop();
  }
  else {
    ctx.strokeStyle = color.value;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(Math.min(drag.x, p.x), Math.min(drag.y, p.y), Math.abs(p.x - drag.x), Math.abs(p.y - drag.y));
    ctx.setLineDash([]);
  }
}
function up(e: MouseEvent) {
  if (!drag || !img) {
    return;
  }
  const p = pos(e);
  if (Math.hypot(p.x - drag.x, p.y - drag.y) > 3) {
    ops.value.push({ tool: tool.value, x1: drag.x, y1: drag.y, x2: p.x, y2: p.y, color: color.value });
    redoStack.value = [];
  }
  drag = null;
  render();
}

function undo() {
  const o = ops.value.pop();
  if (o) {
    redoStack.value.push(o);
  }
  render();
}
function redo() {
  const o = redoStack.value.pop();
  if (o) {
    ops.value.push(o);
  }
  render();
}
function clearAll() {
  ops.value = [];
  redoStack.value = [];
  render();
}
function download() {
  const c = canvasRef.value;
  if (!c) {
    return;
  }
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = 'annotated.png';
  a.click();
}

onMounted(() => {});
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      Images are processed entirely in your browser on an HTML5 canvas — nothing is uploaded.
    </c-alert>

    <c-card>
      <c-file-upload title="Upload a screenshot (PNG / JPG / WebP)" @file-upload="onFile" />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="hasImage">
      <c-card mt-3 title="Tools">
        <div class="toolbar">
          <c-buttons-select v-model:value="tool" :options="toolOpts" />
          <div class="cp">
            <span class="lbl">Color</span>
            <n-color-picker v-model:value="color" :show-alpha="false" :modes="['hex']" size="small" style="width: 120px;" />
          </div>
          <c-input-text v-if="tool === 'text'" v-model:value="textValue" placeholder="Label text" class="tx" />
        </div>
        <div class="acts">
          <c-button size="small" :disabled="!ops.length" @click="undo">
            Undo
          </c-button>
          <c-button size="small" :disabled="!redoStack.length" @click="redo">
            Redo
          </c-button>
          <c-button size="small" variant="text" :disabled="!ops.length" @click="clearAll">
            Clear all
          </c-button>
          <c-button size="small" @click="download">
            Download PNG
          </c-button>
        </div>
        <div class="hint">
          {{ tool === 'text' ? 'Click on the image to place the label.' : 'Click & drag on the image to draw.' }}
        </div>
      </c-card>

      <c-card mt-3 title="Canvas">
        <div class="canvaswrap">
          <canvas
            ref="canvasRef" class="cv"
            @mousedown="down" @mousemove="move" @mouseup="up" @mouseleave="up"
          />
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1100px; margin: 0 auto; width: 100%; }
.toolbar { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
.cp { display: flex; align-items: center; gap: 8px; }
.cp .lbl { color: #6f9f9b; font-size: 13px; }
.tx { width: 200px; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 10px; }
.canvaswrap { overflow: auto; max-height: 70vh; border: 1px solid #0a3a3a; border-radius: 4px; background: #020d0d; }
.cv { display: block; max-width: 100%; cursor: crosshair; }
</style>
