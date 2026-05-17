<script setup lang="ts">
import { computed, ref } from 'vue';

type Status = 'ok' | 'warning' | 'error' | 'info';
interface LineResult { n: number; text: string; status: Status; message: string }

const sample = `Defaults    env_reset
Defaults    secure_path="/usr/sbin:/usr/bin:/sbin:/bin"

# Host alias
Host_Alias  WEBSERVERS = web1, web2

root    ALL=(ALL:ALL) ALL
%admin  ALL=(ALL) ALL
%sudo   ALL=(ALL:ALL) ALL
deploy  ALL=(ALL) NOPASSWD: /usr/bin/systemctl restart myapp
backup  ALL=(ALL) NOPASSWD: ALL`;

const input = ref(sample);

const aliasRe = /^(User_Alias|Runas_Alias|Host_Alias|Cmnd_Alias)\s+[A-Z][A-Z0-9_]*\s*=\s*.+/;
const defaultsRe = /^Defaults\b/;
const specRe = /^(%?[\w.\-+]+|#\d+)\s+\S+\s*=\s*\(?.*\)?.*$/;

const results = computed<LineResult[]>(() => {
  return input.value.split('\n').map((raw, idx) => {
    const n = idx + 1;
    const text = raw;
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) {
      return { n, text, status: 'info' as Status, message: line === '' ? 'blank' : 'comment' };
    }
    if (defaultsRe.test(line)) {
      return { n, text, status: 'ok' as Status, message: 'Defaults directive' };
    }
    if (aliasRe.test(line)) {
      return { n, text, status: 'ok' as Status, message: 'Alias definition' };
    }
    if (/=\s*\(?.*\)?\s*$/.test(line) && !line.includes('=')) {
      return { n, text, status: 'error' as Status, message: 'Missing "=" — invalid user specification' };
    }
    if (!line.includes('=')) {
      return { n, text, status: 'error' as Status, message: 'Not a valid sudoers directive (no "=" found)' };
    }
    if (!specRe.test(line)) {
      return { n, text, status: 'error' as Status, message: 'Malformed user specification' };
    }
    // dangerous patterns
    if (/NOPASSWD:\s*ALL\s*$/.test(line) && /=\s*\(\s*ALL/.test(line)) {
      return { n, text, status: 'warning' as Status, message: 'DANGEROUS: passwordless full root for this principal' };
    }
    if (/=\s*\(\s*ALL\s*:?\s*ALL?\s*\)\s*ALL\s*$/.test(line)) {
      return { n, text, status: 'warning' as Status, message: 'Broad grant: full ALL=(ALL) ALL — scope down if possible' };
    }
    if (/NOPASSWD:/.test(line)) {
      return { n, text, status: 'ok' as Status, message: 'Valid spec (NOPASSWD — ensure command path is absolute)' };
    }
    return { n, text, status: 'ok' as Status, message: 'Valid user specification' };
  });
});

const summary = computed(() => {
  const c = { ok: 0, warning: 0, error: 0, info: 0 };
  for (const r of results.value) {
    c[r.status]++;
  }
  return c;
});

const recommendations = computed(() => {
  const recs: string[] = [];
  if (results.value.some(r => /NOPASSWD:\s*ALL\s*$/.test(r.text))) {
    recs.push('Replace `NOPASSWD: ALL` with an explicit allow-list of absolute command paths.');
  }
  if (!input.value.includes('Defaults') || !/env_reset/.test(input.value)) {
    recs.push('Add `Defaults env_reset` to sanitise the environment.');
  }
  if (!/secure_path/.test(input.value)) {
    recs.push('Set `Defaults secure_path=...` to avoid PATH hijacking.');
  }
  if (summary.value.error > 0) {
    recs.push('Fix syntax errors before running `visudo` — a broken sudoers file can lock out sudo.');
  }
  return recs;
});
</script>

<template>
  <div class="tool">
    <c-card title="Sudoers content">
      <c-input-text v-model:value="input" multiline rows="12" monospace placeholder="Paste your sudoers file…" />
    </c-card>

    <c-card mt-4 title="Validation">
      <div class="sum">
        <span class="b ok">{{ summary.ok }} ok</span>
        <span class="b warn">{{ summary.warning }} warnings</span>
        <span class="b err">{{ summary.error }} errors</span>
      </div>
      <div class="lines">
        <div v-for="r in results" :key="r.n" class="ln" :class="r.status">
          <span class="num">{{ r.n }}</span>
          <code class="src">{{ r.text || ' ' }}</code>
          <span class="msg">{{ r.message }}</span>
        </div>
      </div>
    </c-card>

    <c-card v-if="recommendations.length" mt-4 title="Security recommendations">
      <ul class="recs">
        <li v-for="(r, i) in recommendations" :key="i">
          {{ r }}
        </li>
      </ul>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.sum { display: flex; gap: 10px; margin-bottom: 12px; }
.sum .b { padding: 3px 10px; border-radius: 4px; font-size: 13px; font-family: 'Courier New', monospace; }
.sum .ok { background: rgba(31,191,117,.15); color: #1fbf75; }
.sum .warn { background: rgba(255,176,32,.15); color: #ffb020; }
.sum .err { background: rgba(255,92,124,.15); color: #ff5c7c; }
.lines { display: flex; flex-direction: column; gap: 2px; }
.ln { display: grid; grid-template-columns: 40px 1fr 240px; gap: 10px; align-items: center; padding: 4px 8px; border-radius: 3px; border-left: 3px solid transparent; }
.ln .num { color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; text-align: right; }
.ln .src { color: #cfe; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; }
.ln .msg { font-size: 12px; }
.ln.ok { border-left-color: #1fbf75; } .ln.ok .msg { color: #1fbf75; }
.ln.warning { border-left-color: #ffb020; background: rgba(255,176,32,.06); } .ln.warning .msg { color: #ffb020; }
.ln.error { border-left-color: #ff5c7c; background: rgba(255,92,124,.06); } .ln.error .msg { color: #ff5c7c; }
.ln.info .msg, .ln.info .src { color: #5a7a78; }
.recs { margin: 0; padding-left: 18px; color: #e0f0f0; line-height: 1.7; }
</style>
