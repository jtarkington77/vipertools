<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const op = ref('dedupe-sort');
const opOpts = [
  { label: 'Deduplicate + sort', value: 'dedupe-sort' },
  { label: 'Separate private / public', value: 'split' },
  { label: 'Expand CIDR → IPs', value: 'expand' },
  { label: 'Summarize → CIDRs', value: 'summarize' },
];
const error = ref('');

function ipToInt(ip: string): number | null {
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) {
    return null;
  }
  const o = m.slice(1).map(Number);
  if (o.some(x => x > 255)) {
    return null;
  }
  return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
}
function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}
function isPrivate(n: number): boolean {
  const a = (n >>> 24) & 255;
  const b = (n >>> 16) & 255;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a === 127 || (a === 169 && b === 254);
}

const tokens = computed(() => input.value.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean));

const result = computed(() => {
  error.value = '';
  const toks = tokens.value;
  if (!toks.length) {
    return null;
  }
  const valid: string[] = [];
  const invalid: string[] = [];
  const ipInts: number[] = [];
  const cidrs: { net: number; bits: number; raw: string }[] = [];

  for (const t of toks) {
    if (t.includes('/')) {
      const [ip, b] = t.split('/');
      const n = ipToInt(ip);
      const bits = Number(b);
      if (n === null || Number.isNaN(bits) || bits < 0 || bits > 32) {
        invalid.push(t);
        continue;
      }
      const mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0;
      cidrs.push({ net: (n & mask) >>> 0, bits, raw: `${intToIp((n & mask) >>> 0)}/${bits}` });
      valid.push(t);
    }
    else {
      const n = ipToInt(t);
      if (n === null) {
        invalid.push(t);
        continue;
      }
      ipInts.push(n);
      valid.push(t);
    }
  }

  const inputCount = toks.length;
  let output: string[] = [];
  let extra = '';

  if (op.value === 'split') {
    const uniq = [...new Set(ipInts)].sort((a, b) => a - b);
    const priv = uniq.filter(isPrivate).map(intToIp);
    const pub = uniq.filter(n => !isPrivate(n)).map(intToIp);
    output = [`# Private (${priv.length})`, ...priv, '', `# Public (${pub.length})`, ...pub];
    if (cidrs.length) {
      extra = `${cidrs.length} CIDR(s) ignored in split mode.`;
    }
  }
  else if (op.value === 'expand') {
    let total = 0;
    const out: string[] = [];
    for (const c of [...new Map(cidrs.map(c => [c.raw, c])).values()]) {
      const size = 2 ** (32 - c.bits);
      total += size;
      if (total > 1000) {
        extra = `Stopped — expansion exceeds 1000 IPs (capped). Narrow the CIDRs.`;
        break;
      }
      for (let i = 0; i < size; i++) {
        out.push(intToIp((c.net + i) >>> 0));
      }
    }
    output = [...new Set([...out, ...ipInts.map(intToIp)])];
  }
  else if (op.value === 'summarize') {
    // collapse consecutive IPs into the largest aligned CIDR blocks
    const sorted = [...new Set(ipInts)].sort((a, b) => a - b);
    let i = 0;
    const blocks: string[] = [];
    while (i < sorted.length) {
      let start = sorted[i];
      let maxBits = 32;
      while (maxBits > 0) {
        const size = 2 ** (32 - (maxBits - 1));
        if (start % size !== 0) {
          break;
        }
        let ok = true;
        for (let k = 0; k < size; k++) {
          if (sorted[i + k] !== start + k) {
            ok = false;
            break;
          }
        }
        if (!ok) {
          break;
        }
        maxBits--;
      }
      const size = 2 ** (32 - maxBits);
      blocks.push(`${intToIp(start)}/${maxBits}`);
      i += size;
      start += size;
    }
    output = [...new Set([...blocks, ...cidrs.map(c => c.raw)])].sort();
  }
  else {
    // dedupe + numeric sort (ips then cidrs)
    const ipPart = [...new Set(ipInts)].sort((a, b) => a - b).map(intToIp);
    const cidrPart = [...new Map(cidrs.map(c => [c.raw, c])).values()].sort((a, b) => a.net - b.net || a.bits - b.bits).map(c => c.raw);
    output = [...ipPart, ...cidrPart];
  }

  return { inputCount, outputCount: output.filter(l => l && !l.startsWith('#')).length, output, invalid, extra };
});
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      All processing happens in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="IPs / CIDRs (one per line or comma/space separated)" multiline :rows="8" monospace />
      <c-select v-model:value="op" :options="opOpts" label="Operation" mt-2 />
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Summary">
        <div class="meta">
          Input tokens: <b>{{ result.inputCount }}</b> · Output entries: <b>{{ result.outputCount }}</b>
          <span v-if="result.invalid.length"> · <span class="bad">{{ result.invalid.length }} invalid</span></span>
        </div>
        <div v-if="result.extra" class="warn">
          {{ result.extra }}
        </div>
        <div v-if="result.invalid.length" class="warn">
          Invalid: {{ result.invalid.slice(0, 30).join(', ') }}{{ result.invalid.length > 30 ? '…' : '' }}
        </div>
      </c-card>
      <c-card mt-3 title="Output">
        <pre class="out">{{ result.output.join('\n') }}</pre>
        <c-button size="small" mt-2 @click="copy(result.output.join('\n'), { notificationMessage: 'Output copied' })">
          Copy output
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.meta { color: #6f9f9b; font-size: 13px; }
.meta b { color: #00d4c8; font-family: 'Courier New', monospace; }
.bad { color: #ff5c7c; }
.warn { color: #f5a623; font-size: 13px; margin-top: 6px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 360px; overflow: auto; }
</style>
