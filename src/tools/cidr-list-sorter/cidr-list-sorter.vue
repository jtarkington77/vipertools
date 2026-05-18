<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const removeOverlaps = ref(true);
const mergeAdjacent = ref(true);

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

interface C { net: number; bits: number; size: number }

const result = computed(() => {
  const toks = input.value.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean);
  if (!toks.length) {
    return null;
  }
  const invalid: string[] = [];
  let parsed: C[] = [];
  for (const t of toks) {
    const [ip, b] = t.split('/');
    const n = ipToInt(ip);
    const bits = b === undefined ? 32 : Number(b);
    if (n === null || Number.isNaN(bits) || bits < 0 || bits > 32) {
      invalid.push(t);
      continue;
    }
    const mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0;
    parsed.push({ net: (n & mask) >>> 0, bits, size: 2 ** (32 - bits) });
  }
  // dedupe exact
  const seen = new Set<string>();
  parsed = parsed.filter((c) => {
    const k = `${c.net}/${c.bits}`;
    if (seen.has(k)) {
      return false;
    }
    seen.add(k);
    return true;
  });
  // sort by network then prefix
  parsed.sort((a, b) => a.net - b.net || a.bits - b.bits);

  const overlaps: string[] = [];
  let working = [...parsed];
  if (removeOverlaps.value) {
    const kept: C[] = [];
    for (const c of working) {
      const container = kept.find(k => c.net >= k.net && (c.net + c.size - 1) <= (k.net + k.size - 1));
      if (container) {
        overlaps.push(`${intToIp(c.net)}/${c.bits} ⊂ ${intToIp(container.net)}/${container.bits}`);
      }
      else {
        kept.push(c);
      }
    }
    working = kept;
  }

  if (mergeAdjacent.value) {
    let changed = true;
    while (changed) {
      changed = false;
      working.sort((a, b) => a.net - b.net || a.bits - b.bits);
      for (let i = 0; i < working.length - 1; i++) {
        const a = working[i];
        const b = working[i + 1];
        // two equal-size siblings that align to one bigger block
        if (a.bits === b.bits && a.bits > 0) {
          const parentSize = a.size * 2;
          if (a.net % parentSize === 0 && b.net === a.net + a.size) {
            working.splice(i, 2, { net: a.net, bits: a.bits - 1, size: parentSize });
            changed = true;
            break;
          }
        }
      }
    }
  }

  working.sort((a, b) => a.net - b.net || a.bits - b.bits);
  const totalIps = working.reduce((s, c) => s + c.size, 0);
  return {
    output: working.map(c => `${intToIp(c.net)}/${c.bits}`),
    inputCount: toks.length,
    outputCount: working.length,
    invalid,
    overlaps,
    totalIps,
  };
});
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      All CIDR maths runs locally in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="CIDR list (one per line or comma/space separated)" multiline :rows="8" monospace placeholder="10.0.0.0/8&#10;10.1.0.0/16&#10;192.168.0.0/25&#10;192.168.0.128/25" />
      <div class="opts">
        <n-checkbox v-model:checked="removeOverlaps">
          Remove contained/overlapping CIDRs
        </n-checkbox>
        <n-checkbox v-model:checked="mergeAdjacent">
          Merge adjacent into supernets
        </n-checkbox>
      </div>
    </c-card>

    <template v-if="result">
      <c-card mt-4 title="Summary">
        <div class="meta">
          In: <b>{{ result.inputCount }}</b> · Out: <b>{{ result.outputCount }}</b> · Total IPs covered: <b>{{ result.totalIps.toLocaleString() }}</b>
        </div>
        <div v-if="result.invalid.length" class="warn">
          {{ result.invalid.length }} invalid: {{ result.invalid.slice(0, 20).join(', ') }}
        </div>
        <div v-if="result.overlaps.length" class="warn">
          Overlaps removed: {{ result.overlaps.slice(0, 15).join(' · ') }}{{ result.overlaps.length > 15 ? '…' : '' }}
        </div>
      </c-card>
      <c-card mt-3 title="Sorted CIDR list">
        <pre class="out">{{ result.output.join('\n') }}</pre>
        <c-button size="small" mt-2 @click="copy(result.output.join('\n'), { notificationMessage: 'CIDR list copied' })">
          Copy
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.opts { display: flex; gap: 18px; margin-top: 12px; flex-wrap: wrap; }
.meta { color: #6f9f9b; font-size: 13px; }
.meta b { color: #00d4c8; font-family: 'Courier New', monospace; }
.warn { color: #f5a623; font-size: 13px; margin-top: 6px; word-break: break-all; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 360px; overflow: auto; }
</style>
