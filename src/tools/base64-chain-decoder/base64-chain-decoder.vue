<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const input = ref('');
const manualMode = ref(false);
const manualSeq = ref('base64');
const seqOpts = ['base64', 'url', 'html', 'hex', 'rot13', 'reverse'].map(v => ({ label: v, value: v }));

function isPrintable(s: string) {
  if (!s) {
    return false;
  }
  let printable = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126) || c > 160) {
      printable++;
    }
  }
  return printable / s.length > 0.85;
}

function tryBase64(s: string): string | null {
  const t = s.trim().replace(/\s+/g, '');
  if (t.length < 8 || t.length % 4 !== 0 || !/^[A-Z0-9+/=]+$/i.test(t)) {
    // try url-safe / unpadded
    const u = t.replace(/-/g, '+').replace(/_/g, '/');
    const pad = u + '='.repeat((4 - (u.length % 4)) % 4);
    if (u.length >= 8 && /^[A-Z0-9+/=]+$/i.test(pad)) {
      try {
        const d = decodeURIComponent(escape(atob(pad)));
        return isPrintable(d) && d !== s ? d : null;
      }
      catch { return null; }
    }
    return null;
  }
  try {
    const d = decodeURIComponent(escape(atob(t)));
    return isPrintable(d) && d !== s ? d : null;
  }
  catch { return null; }
}
function tryUrl(s: string): string | null {
  if (!/%[0-9a-f]{2}/i.test(s)) {
    return null;
  }
  try {
    const d = decodeURIComponent(s);
    return d !== s ? d : null;
  }
  catch { return null; }
}
function tryHtml(s: string): string | null {
  if (!/&(#x?[0-9a-f]+|[a-z]+);/i.test(s)) {
    return null;
  }
  const map: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' };
  const d = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, e) => map[e.toLowerCase()] ?? m);
  return d !== s ? d : null;
}
function tryHex(s: string): string | null {
  const t = s.trim().replace(/0x/gi, '').replace(/[\s,:]/g, '');
  if (t.length < 8 || t.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(t)) {
    return null;
  }
  let out = '';
  for (let i = 0; i < t.length; i += 2) {
    out += String.fromCharCode(Number.parseInt(t.substr(i, 2), 16));
  }
  return isPrintable(out) && out !== s ? out : null;
}
function tryRot13(s: string): string | null {
  if (!/[a-z]/i.test(s)) {
    return null;
  }
  return s.replace(/[a-z]/gi, c =>
    String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c.charCodeAt(0) + 13) ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
}
function tryReverse(s: string): string {
  return s.split('').reverse().join('');
}

const DECODERS: Record<string, (s: string) => string | null> = {
  base64: tryBase64,
  url: tryUrl,
  html: tryHtml,
  hex: tryHex,
  rot13: tryRot13,
  reverse: (s: string) => {
    const r = tryReverse(s);
    return r !== s ? r : null;
  },
};

const SUSPICIOUS = [
  { re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/, label: 'IPv4 address' },
  { re: /https?:\/\/[^\s'"]+/i, label: 'URL' },
  { re: /\b(?:Invoke-Expression|IEX|DownloadString|FromBase64String|powershell|cmd\.exe|\/bin\/sh|eval\(|base64 -d|wget |curl )\b/i, label: 'Execution / download primitive' },
  { re: /\b[A-Za-z]:\\\\?(?:Windows|Users|Temp|ProgramData)\\/i, label: 'Windows path' },
  { re: /\\u[0-9a-f]{4}/i, label: 'Unicode escape' },
];

interface Step { layer: number; method: string; value: string }

const result = computed(() => {
  const start = input.value;
  if (!start.trim()) {
    return null;
  }
  const steps: Step[] = [];
  let cur = start;

  if (manualMode.value) {
    for (const m of manualSeq.value.split(/[\s,>-]+/).filter(Boolean)) {
      const fn = DECODERS[m];
      if (!fn) {
        continue;
      }
      const out = fn(cur);
      if (out == null) {
        steps.push({ layer: steps.length + 1, method: `${m} (no change / failed)`, value: cur });
        break;
      }
      cur = out;
      steps.push({ layer: steps.length + 1, method: m, value: cur });
    }
  }
  else {
    const order = ['base64', 'hex', 'url', 'html', 'rot13', 'reverse'];
    for (let guard = 0; guard < 12; guard++) {
      let progressed = false;
      for (const m of order) {
        const out = DECODERS[m](cur);
        if (out != null && out !== cur && out.length > 0) {
          cur = out;
          steps.push({ layer: steps.length + 1, method: m, value: cur });
          progressed = true;
          break;
        }
      }
      if (!progressed) {
        break;
      }
    }
  }

  const final = steps.length ? steps[steps.length - 1].value : start;
  const flags = SUSPICIOUS.filter(s => s.re.test(final)).map(s => s.label);
  return { steps, final, flags };
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      All decoding happens in your browser. Nothing is sent anywhere.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="input" label="Encoded input" multiline :rows="5" monospace placeholder="Paste a possibly multi-layer encoded string…" />
      <div class="opts">
        <n-checkbox v-model:checked="manualMode">
          Manual decode sequence
        </n-checkbox>
        <c-input-text
          v-if="manualMode" v-model:value="manualSeq"
          placeholder="e.g. base64 > reverse > base64" class="grow"
        />
        <span v-if="manualMode" class="hint">methods: {{ seqOpts.map(o => o.value).join(', ') }}</span>
      </div>
    </c-card>

    <template v-if="result">
      <c-alert v-if="result.flags.length" type="error" title="⚠ Suspicious content in final result" mt-4>
        Detected: {{ result.flags.join(', ') }}. Treat the decoded output as potentially malicious.
      </c-alert>

      <c-card v-if="!result.steps.length" mt-4 title="No further decoding">
        <div class="muted">
          No recognised encoding layer was detected (or no change produced).
        </div>
      </c-card>

      <c-card v-for="s in result.steps" :key="s.layer" mt-3 :title="`Step ${s.layer} — ${s.method}`">
        <pre class="out">{{ s.value }}</pre>
        <c-button size="small" mt-2 @click="copy(s.value, { notificationMessage: `Step ${s.layer} copied` })">
          Copy
        </c-button>
      </c-card>

      <c-card v-if="result.steps.length" mt-3 class="finalcard" title="Final result">
        <pre class="out">{{ result.final }}</pre>
        <c-button size="small" mt-2 @click="copy(result.final, { notificationMessage: 'Final result copied' })">
          Copy final
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.opts { margin-top: 12px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.opts .grow { flex: 1; min-width: 200px; }
.hint { color: #6f9f9b; font-size: 12px; font-family: 'Courier New', monospace; }
.muted { color: #6f9f9b; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.finalcard { border-color: #00d4c8 !important; }
</style>
