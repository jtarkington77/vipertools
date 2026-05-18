<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');

const DANGEROUS = ['Invoke-Expression', 'IEX', 'DownloadString', 'DownloadFile', 'DownloadData', 'Start-Process', 'Invoke-WebRequest', 'Invoke-RestMethod', 'New-Object Net.WebClient', 'FromBase64String', 'Reflection.Assembly', 'AmsiUtils', 'amsiInitFailed', 'VirtualProtect', 'Add-MpPreference', 'Set-MpPreference', 'rundll32', 'regsvr32', 'bitsadmin', 'certutil', '-EncodedCommand', 'WScript.Shell', 'CreateThread', 'Invoke-Mimikatz', 'Net.Sockets.TCPClient'];

function deob(src: string) {
  const steps: { name: string; sample: string }[] = [];
  let s = src;

  // 1. Backtick removal
  if (/`/.test(s)) {
    s = s.replace(/`/g, '');
    steps.push({ name: 'Removed backtick escape characters', sample: s.slice(0, 160) });
  }

  // 2. -EncodedCommand base64 (UTF-16LE)
  const enc = s.match(/-e(?:nc(?:odedcommand)?)?\s+([A-Za-z0-9+/=]{16,})/i);
  if (enc) {
    try {
      const bin = atob(enc[1]);
      let dec = '';
      for (let i = 0; i < bin.length; i += 2) {
        dec += String.fromCharCode(bin.charCodeAt(i) + (bin.charCodeAt(i + 1) << 8));
      }
      s = s.replace(enc[1], dec);
      steps.push({ name: 'Decoded -EncodedCommand (Base64 UTF-16LE)', sample: dec.slice(0, 200) });
    }
    catch { /* ignore */ }
  }

  // 3. [System.Convert]::FromBase64String('...') with text payloads
  s = s.replace(/\[(?:System\.)?(?:Text\.Encoding)\]::(?:UTF8|ASCII|Unicode)\.GetString\(\s*\[(?:System\.)?Convert\]::FromBase64String\(\s*['"]([A-Za-z0-9+/=]+)['"]\s*\)\s*\)/gi, (m, b) => {
    try {
      const d = atob(b);
      steps.push({ name: 'Decoded FromBase64String(...) payload', sample: d.slice(0, 200) });
      return `'${d}'`;
    }
    catch { return m; }
  });

  // 4. [char]NN concatenation
  if (/\[char\]\s*\d+/i.test(s)) {
    s = s.replace(/(?:\[char\]\s*(\d+)\s*\+?\s*)+/gi, (m) => {
      const codes = [...m.matchAll(/\[char\]\s*(\d+)/gi)].map(x => Number(x[1]));
      return `'${codes.map(c => String.fromCharCode(c)).join('')}'`;
    });
    steps.push({ name: 'Resolved [char]NN sequences', sample: s.slice(0, 200) });
  }

  // 5. -join on char arrays / split-join
  s = s.replace(/\(\s*((?:'[^']'\s*,\s*)+'[^']')\s*\)\s*-join\s*''/gi, (m, list) => {
    const chars = [...list.matchAll(/'([^'])'/g)].map(x => x[1]).join('');
    steps.push({ name: 'Collapsed char array -join \'\'', sample: chars.slice(0, 120) });
    return `'${chars}'`;
  });

  // 6. -replace literal obfuscation
  s = s.replace(/'([^']*)'\s*-replace\s*'([^']*)'\s*,\s*'([^']*)'/gi, (m, str, a, b) => {
    try {
      const r = str.replace(new RegExp(a, 'g'), b);
      steps.push({ name: `Applied -replace '${a}' -> '${b}'`, sample: r.slice(0, 120) });
      return `'${r}'`;
    }
    catch { return m; }
  });

  // 7. -f format strings  '{0}{1}' -f 'a','b'
  s = s.replace(/'([^']*\{\d+\}[^']*)'\s*-f\s*((?:'[^']*'\s*,?\s*)+)/gi, (m, fmt, args) => {
    const parts = [...args.matchAll(/'([^']*)'/g)].map(x => x[1]);
    const r = fmt.replace(/\{(\d+)\}/g, (_: string, n: string) => parts[Number(n)] ?? '');
    steps.push({ name: 'Resolved -f format string', sample: r.slice(0, 120) });
    return `'${r}'`;
  });

  // 8. String concatenation 'a'+'b'
  if (/'[^']*'\s*\+\s*'[^']*'/.test(s)) {
    let prev;
    do {
      prev = s;
      s = s.replace(/'([^']*)'\s*\+\s*'([^']*)'/g, "'$1$2'");
    } while (s !== prev);
    steps.push({ name: 'Concatenated adjacent string literals', sample: s.slice(0, 200) });
  }

  // 9. Reverse: ('gnirts')[-1..-N] -join '' or [array]::Reverse
  s = s.replace(/\(\s*'([^']+)'\s*\)\s*\[\s*-1\.\.-?\d*\s*\]\s*-join\s*''/gi, (m, str) => {
    const r = str.split('').reverse().join('');
    steps.push({ name: 'Reversed string', sample: r.slice(0, 120) });
    return `'${r}'`;
  });

  return { output: s, steps };
}

const result = computed(() => (input.value.trim() ? deob(input.value) : null));
const dangerous = computed(() => {
  if (!result.value) {
    return [];
  }
  const o = result.value.output;
  return DANGEROUS.filter(d => new RegExp(d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(o));
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Deobfuscation is performed locally with safe string transforms — the script is never executed or uploaded.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Obfuscated PowerShell" multiline :rows="8" monospace placeholder="Paste obfuscated PowerShell…" />
    </c-card>

    <template v-if="result">
      <c-alert v-if="dangerous.length" type="error" title="⚠ Dangerous cmdlets / primitives detected" mt-4>
        {{ dangerous.join(', ') }}
      </c-alert>

      <c-card mt-4 :title="`Deobfuscation steps (${result.steps.length})`">
        <div v-if="!result.steps.length" class="muted">
          No known obfuscation transforms matched (input may be plain or use an unsupported technique).
        </div>
        <div v-for="(st, i) in result.steps" :key="i" class="step">
          <div class="sname">
            {{ i + 1 }}. {{ st.name }}
          </div>
          <code class="ssample">{{ st.sample }}</code>
        </div>
      </c-card>

      <c-card mt-3 class="finalcard" title="Deobfuscated output">
        <pre class="out">{{ result.output }}</pre>
        <c-button size="small" mt-2 @click="copy(result.output, { notificationMessage: 'Output copied' })">
          Copy
        </c-button>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.muted { color: #6f9f9b; }
.step { padding: 8px 0; border-bottom: 1px solid #082b2b; }
.sname { color: #00d4c8; font-size: 13px; }
.ssample { display: block; margin-top: 4px; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; white-space: pre-wrap; }
.finalcard { border-color: #00d4c8 !important; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
</style>
