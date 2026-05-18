<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const input = ref(`$ErrorActionPreference = "Stop"
Write-Host "Starting"
Get-Service |
  Where-Object { $_.Status -eq "Running" } |
  Select-Object Name
Write-Host "Done"`);

const separator = ref<'semicolon' | 'backtick'>('semicolon');
const sepOpts = [
  { label: 'Join with semicolons (;)', value: 'semicolon' },
  { label: 'Join with backticks (` )', value: 'backtick' },
];
const encode = ref(false);

// PowerShell reserved / automatic variables that cannot be reassigned.
const RESERVED = ['$PID', '$PSVersionTable', '$Host', '$Profile', '$PSHome', '$PSScriptRoot', '$PSCommandPath', '$args', '$input', '$MyInvocation', '$PSBoundParameters', '$Error', '$true', '$false', '$null'];

const reservedFound = computed(() => {
  const text = input.value;
  const found: string[] = [];
  for (const v of RESERVED) {
    // $name not preceded/followed by another identifier char (PS vars are case-insensitive)
    const re = new RegExp(`(?<![\\w$])\\$${v.slice(1)}(?![\\w])`, 'i');
    if (re.test(text)) {
      found.push(v);
    }
  }
  return found;
});

// Strip quoted-string contents so braces/pipes inside strings don't affect
// block-depth tracking.
function stripStrings(s: string): string {
  return s.replace(/'[^']*'/g, '\'\'').replace(/"[^"]*"/g, '""');
}

const oneLiner = computed(() => {
  // 1. Clean physical lines (drop blanks & comment-only lines).
  const cl = input.value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l !== '' && !l.startsWith('#'));

  // 2. Merge continuations into logical lines:
  //    - trailing backtick  -> remove it, join next with a space
  //    - trailing pipe, or next line starting with | -> same pipeline, join w/ space
  const logical: string[] = [];
  let i = 0;
  while (i < cl.length) {
    let cur = cl[i];
    for (;;) {
      const t = cur.replace(/\s+$/, '');
      const next = i + 1 < cl.length ? cl[i + 1] : undefined;
      if (next === undefined) {
        break;
      }
      const endsBacktick = t.endsWith('`');
      const endsPipe = t.endsWith('|');
      const nextStartsPipe = next.startsWith('|');
      if (endsBacktick) {
        cur = `${t.slice(0, -1).replace(/\s+$/, '')} ${next}`;
        i++;
        continue;
      }
      if (endsPipe || nextStartsPipe) {
        cur = `${t} ${next}`;
        i++;
        continue;
      }
      break;
    }
    logical.push(cur.trim());
    i++;
  }

  // 3. Emit with the correct separator, tracking {} block depth.
  let depth = 0;
  let out = '';
  for (let k = 0; k < logical.length; k++) {
    const seg = logical[k];
    if (k > 0) {
      const prev = logical[k - 1];
      // Inside a script block (or right after a line that opened one) the
      // join MUST be a semicolon regardless of the selected mode — a backtick
      // before a `;` is invalid PowerShell.
      const insideBlock = depth > 0 || /\{\s*$/.test(prev);
      if (insideBlock || separator.value === 'semicolon') {
        out += '; ';
      }
      else {
        // top-level backtick mode: backtick continuation requires a newline
        out += ' `\n';
      }
    }
    out += seg;
    // update block depth from this segment (ignoring braces inside strings)
    for (const ch of stripStrings(seg)) {
      if (ch === '{') {
        depth++;
      }
      else if (ch === '}') {
        depth = Math.max(0, depth - 1);
      }
    }
  }
  return out;
});

const encoded = computed(() => {
  // PowerShell -EncodedCommand expects base64 of UTF-16LE
  const s = oneLiner.value;
  const buf = new Uint8Array(s.length * 2);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    buf[i * 2] = c & 0xFF;
    buf[i * 2 + 1] = (c >> 8) & 0xFF;
  }
  let bin = '';
  for (let i = 0; i < buf.length; i++) {
    bin += String.fromCharCode(buf[i]);
  }
  return btoa(bin);
});

const output = computed(() => (encode.value
  ? `powershell.exe -NoProfile -EncodedCommand ${encoded.value}`
  : oneLiner.value));
</script>

<template>
  <div class="tool">
    <c-card title="Multiline PowerShell">
      <c-input-text v-model:value="input" multiline rows="12" monospace placeholder="Paste your PowerShell script…" />
    </c-card>

    <c-alert v-if="reservedFound.length" type="warning" title="Reserved / automatic variables detected" mt-3>
      The following PowerShell reserved variables appear in your input and
      <strong>cannot be reassigned</strong> — attempting to set them will throw a runtime error:
      <div class="reserved">
        {{ reservedFound.join('  ') }}
      </div>
      Remove or rename any assignments to these before running the one-liner.
    </c-alert>

    <c-card mt-3 title="Options">
      <c-buttons-select v-model:value="separator" :options="sepOpts" label="Joining" mb-3 />
      <n-checkbox v-model:checked="encode">
        Output as <code>-EncodedCommand</code> (base64 UTF-16LE, for RMM tools)
      </n-checkbox>
    </c-card>

    <c-card mt-4 title="One-liner output">
      <pre class="out">{{ output }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(output, { notificationMessage: 'One-liner copied' })">
          Copy
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.reserved { font-family: 'Courier New', monospace; color: #f5a623; margin: 8px 0; word-break: break-all; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
code { background: #020d0d; padding: 1px 5px; border-radius: 3px; color: #00d4c8; }
</style>
