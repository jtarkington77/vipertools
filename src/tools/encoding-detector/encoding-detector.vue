<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');

const MORSE: Record<string, string> = {
  '.-': 'A', '-...': 'B', '-.-.': 'C', '-..': 'D', '.': 'E', '..-.': 'F', '--.': 'G', '....': 'H', '..': 'I', '.---': 'J', '-.-': 'K', '.-..': 'L', '--': 'M', '-.': 'N', '---': 'O', '.--.': 'P', '--.-': 'Q', '.-.': 'R', '...': 'S', '-': 'T', '..-': 'U', '...-': 'V', '.--': 'W', '-..-': 'X', '-.--': 'Y', '--..': 'Z', '-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9' };

function rot13(s: string) {
  return s.replace(/[a-z]/gi, (c) => {
    const b = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });
}

interface Det { name: string; confidence: number; decode: () => string }

const detections = computed<Det[]>(() => {
  const s = input.value.trim();
  if (!s) {
    return [];
  }
  const out: Det[] = [];

  // Base64
  const b64 = s.replace(/\s+/g, '');
  if (/^[A-Z0-9+/]+={0,2}$/i.test(b64) && b64.length >= 8 && b64.length % 4 === 0) {
    out.push({ name: 'Base64 (standard)', confidence: 0.85, decode: () => { try { return decodeURIComponent(escape(atob(b64))); } catch { return atob(b64); } } });
  }
  else if (/^[A-Z0-9\-_]+={0,2}$/i.test(b64) && b64.length >= 8) {
    out.push({ name: 'Base64 (URL-safe / unpadded)', confidence: 0.7, decode: () => { const u = b64.replace(/-/g, '+').replace(/_/g, '/'); const p = u + '='.repeat((4 - u.length % 4) % 4); try { return decodeURIComponent(escape(atob(p))); } catch { return atob(p); } } });
  }

  if (/%[0-9a-f]{2}/i.test(s)) {
    out.push({ name: 'URL encoding (%XX)', confidence: 0.9, decode: () => { try { return decodeURIComponent(s); } catch { return s; } } });
  }
  if (/&(#x?[0-9a-f]+|[a-z]+);/i.test(s)) {
    out.push({ name: 'HTML entities', confidence: 0.9, decode: () => { const d = document.createElement('textarea'); d.innerHTML = s; return d.value; } });
  }
  const hx = s.replace(/0x/gi, '').replace(/[\s,:]/g, '');
  if (/^[0-9a-f]+$/i.test(hx) && hx.length >= 4 && hx.length % 2 === 0) {
    out.push({ name: 'Hex string', confidence: 0.8, decode: () => { let r = ''; for (let i = 0; i < hx.length; i += 2) { r += String.fromCharCode(Number.parseInt(hx.substr(i, 2), 16)); } return r; } });
  }
  const bin = s.replace(/\s/g, '');
  if (/^[01]+$/.test(bin) && bin.length >= 8 && bin.length % 8 === 0) {
    out.push({ name: 'Binary (8-bit)', confidence: 0.85, decode: () => { let r = ''; for (let i = 0; i < bin.length; i += 8) { r += String.fromCharCode(Number.parseInt(bin.substr(i, 8), 2)); } return r; } });
  }
  if (/\\u[0-9a-f]{4}/i.test(s)) {
    out.push({ name: 'Unicode escapes (\\uXXXX)', confidence: 0.9, decode: () => s.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(Number.parseInt(h, 16))) });
  }
  if (/^[.\-/\s]+$/.test(s) && /[.\-]/.test(s)) {
    out.push({ name: 'Morse code', confidence: 0.8, decode: () => s.trim().split(/\s*\/\s*|\s{2,}/).map(w => w.trim().split(/\s+/).map(c => MORSE[c] ?? '').join('')).join(' ') });
  }
  if (/^[a-z\s]+$/i.test(s) && s.length > 3) {
    out.push({ name: 'ROT13', confidence: 0.4, decode: () => rot13(s) });
  }
  out.push({ name: 'Reverse / mirrored text', confidence: 0.3, decode: () => s.split('').reverse().join('') });

  return out.sort((a, b) => b.confidence - a.confidence);
});

const decoded = ref<Record<number, string>>({});
function doDecode(i: number, d: Det) {
  try {
    decoded.value = { ...decoded.value, [i]: d.decode() };
  }
  catch (e: any) {
    decoded.value = { ...decoded.value, [i]: `(decode failed: ${e?.message ?? e})` };
  }
}
function confLabel(c: number) {
  return c >= 0.8 ? 'high' : c >= 0.5 ? 'medium' : 'low';
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Detection and decoding happen entirely in your browser.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Suspicious string" multiline :rows="4" monospace placeholder="Paste a string of unknown encoding…" />
    </c-card>

    <c-card v-if="detections.length" mt-4 :title="`${detections.length} possible encoding(s)`">
      <div v-for="(d, i) in detections" :key="i" class="det">
        <div class="dhead">
          <span class="dname">{{ d.name }}</span>
          <span class="conf" :class="confLabel(d.confidence)">{{ confLabel(d.confidence) }} confidence</span>
          <c-button size="small" @click="doDecode(i, d)">
            Decode
          </c-button>
        </div>
        <div v-if="decoded[i] !== undefined" class="dres">
          <pre class="out">{{ decoded[i] }}</pre>
          <c-button size="small" variant="text" @click="copy(decoded[i], { notificationMessage: 'Decoded copied' })">
            Copy
          </c-button>
        </div>
      </div>
    </c-card>
    <c-card v-else-if="input.trim()" mt-4>
      <div class="muted">
        No recognised encoding detected.
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.muted { color: #6f9f9b; }
.det { padding: 12px 0; border-bottom: 1px solid #082b2b; }
.dhead { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.dname { color: #00d4c8; font-family: 'Courier New', monospace; font-weight: 700; flex: 1; }
.conf { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; padding: 1px 9px; border-radius: 999px; border: 1px solid; }
.conf.high { color: #1fbf75; border-color: #1fbf75; }
.conf.medium { color: #f5a623; border-color: #f5a623; }
.conf.low { color: #6f9f9b; border-color: #0a3a3a; }
.dres { margin-top: 10px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
