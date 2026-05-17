<script setup lang="ts">
import { computed, ref } from 'vue';

const input = ref('22\n80\n443\n8080-8090\n8085\n3000-3010\n3005');
const error = ref('');

interface Span { raw: string; lo: number; hi: number }

const parsed = computed<{ spans: Span[]; bad: string[] }>(() => {
  const bad: string[] = [];
  const spans: Span[] = [];
  for (const tok of input.value.split(/[\s,]+/).map(s => s.trim()).filter(Boolean)) {
    const m = tok.match(/^(\d{1,5})(?:-(\d{1,5}))?$/);
    if (!m) {
      bad.push(tok);
      continue;
    }
    const lo = Number(m[1]);
    const hi = m[2] ? Number(m[2]) : lo;
    if (lo > 65535 || hi > 65535 || lo < 0 || hi < lo) {
      bad.push(tok);
      continue;
    }
    spans.push({ raw: tok, lo, hi });
  }
  return { spans, bad };
});

const conflicts = computed(() => {
  error.value = parsed.value.bad.length ? `Ignored invalid entries: ${parsed.value.bad.join(', ')}` : '';
  const s = parsed.value.spans;
  const out: { a: string; b: string; overlap: string }[] = [];
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j < s.length; j++) {
      const lo = Math.max(s[i].lo, s[j].lo);
      const hi = Math.min(s[i].hi, s[j].hi);
      if (lo <= hi) {
        out.push({ a: s[i].raw, b: s[j].raw, overlap: lo === hi ? String(lo) : `${lo}-${hi}` });
      }
    }
  }
  return out;
});
</script>

<template>
  <div class="tool">
    <c-card>
      <c-input-text
        v-model:value="input"
        label="Ports / ranges (one per line or comma separated)"
        placeholder="22&#10;8080-8090&#10;8085"
        multiline
        :rows="7"
        monospace
      />
      <c-alert v-if="error" type="warning" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card mt-4 :title="`Result — ${parsed.spans.length} valid entr${parsed.spans.length === 1 ? 'y' : 'ies'}`">
      <div v-if="conflicts.length === 0" class="ok">
        ✓ No conflicts or overlaps detected.
      </div>
      <table v-else class="t">
        <thead>
          <tr><th>Entry A</th><th>Entry B</th><th>Overlapping ports</th></tr>
        </thead>
        <tbody>
          <tr v-for="(c, i) in conflicts" :key="i">
            <td class="mono">
              {{ c.a }}
            </td>
            <td class="mono">
              {{ c.b }}
            </td>
            <td class="mono bad">
              {{ c.overlap }}
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="conflicts.length" class="summary">
        {{ conflicts.length }} conflict{{ conflicts.length === 1 ? '' : 's' }} found — resolve these before deploying firewall/service rules.
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 760px; margin: 0 auto; width: 100%; }
.ok { color: #1fbf75; font-family: 'Courier New', monospace; }
.t { width: 100%; border-collapse: collapse; }
.t th { text-align: left; padding: 8px; color: #00d4c8; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 7px 8px; border-bottom: 1px solid #082b2b; }
.mono { font-family: 'Courier New', monospace; }
.bad { color: #ff5c7c; }
.summary { margin-top: 12px; color: #f5a623; font-size: 13px; }
</style>
