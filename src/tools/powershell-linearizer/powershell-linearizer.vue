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

const oneLiner = computed(() => {
  const lines = input.value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.replace(/`\s*$/, '').trimEnd()); // resolve backtick line-continuations

  // stitch explicit continuations (trailing backtick) and pipes
  const stitched: string[] = [];
  let buffer = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    buffer = buffer === '' ? line : `${buffer} ${line}`;
    if (line.endsWith('|') || /\|\s*$/.test(line)) {
      continue; // pipeline continues on next line
    }
    stitched.push(buffer);
    buffer = '';
  }
  if (buffer) {
    stitched.push(buffer);
  }

  const joiner = separator.value === 'semicolon' ? '; ' : ' `; ';
  return stitched.join(joiner);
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
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
code { background: #020d0d; padding: 1px 5px; border-radius: 3px; color: #00d4c8; }
</style>
