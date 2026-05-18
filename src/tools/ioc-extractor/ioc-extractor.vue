<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const defangOut = ref(true);

function uniq(arr: string[]) {
  return [...new Set(arr)];
}
function isPrivate(ip: string) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|169\.254\.|0\.)/.test(ip);
}

const refanged = computed(() => input.value
  .replace(/\[\.\]/g, '.').replace(/\(\.\)/g, '.').replace(/\{\.\}/g, '.')
  .replace(/h[xX]{2}p(s?):\/\//gi, 'http$1://').replace(/\[:\/\/\]/g, '://')
  .replace(/\[at\]/gi, '@').replace(/\[@\]/g, '@'));

const ioc = computed(() => {
  const t = refanged.value;
  if (!t.trim()) {
    return null;
  }
  const ipv4 = uniq((t.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? []).filter(ip => ip.split('.').every(o => +o <= 255)));
  const ipv6 = uniq(t.match(/\b(?:[a-f0-9]{1,4}:){2,7}[a-f0-9]{1,4}\b/gi) ?? []);
  const urls = uniq(t.match(/\bhttps?:\/\/[^\s"'<>)\]]+/gi) ?? []);
  const emails = uniq(t.match(/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi) ?? []);
  const urlHosts = new Set(urls.map((u) => { try { return new URL(u).hostname; } catch { return ''; } }));
  const domains = uniq((t.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi) ?? []))
    .filter(d => !ipv4.includes(d) && !/\.(png|jpg|gif|css|js|svg|woff2?)$/i.test(d) && !emails.some(e => e.endsWith(d)) && !urlHosts.has(d));
  const md5 = uniq(t.match(/\b[a-f0-9]{32}\b/gi) ?? []);
  const sha1 = uniq(t.match(/\b[a-f0-9]{40}\b/gi) ?? []);
  const sha256 = uniq(t.match(/\b[a-f0-9]{64}\b/gi) ?? []);
  const sha512 = uniq(t.match(/\b[a-f0-9]{128}\b/gi) ?? []);
  const cves = uniq(t.match(/\bCVE-\d{4}-\d{4,7}\b/gi) ?? []);
  const regKeys = uniq(t.match(/\b(?:HKLM|HKCU|HKCR|HKU|HKEY_[A-Z_]+)\\[^\s"'<>]+/g) ?? []);
  const winPaths = uniq(t.match(/\b[A-Z]:\\(?:[^\\/:*?"<>|\r\n]+\\)*[^\\/:*?"<>|\r\n]*/g) ?? []);
  const unixPaths = uniq(t.match(/(?:^|\s)(\/(?:bin|etc|home|opt|root|tmp|usr|var)\/[^\s"'<>]+)/g)?.map(s => s.trim()) ?? []);
  const macs = uniq(t.match(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi) ?? []);
  const yara = uniq(t.match(/\brule\s+([A-Z_]\w*)/gi)?.map(s => s.replace(/rule\s+/i, '')) ?? []);

  return {
    'IPv4 (public)': ipv4.filter(i => !isPrivate(i)),
    'IPv4 (private)': ipv4.filter(isPrivate),
    'IPv6': ipv6,
    'Domains / FQDNs': domains,
    'URLs': urls,
    'Emails': emails,
    'MD5': md5,
    'SHA1': sha1,
    'SHA256': sha256,
    'SHA512': sha512,
    'CVEs': cves,
    'Registry keys': regKeys,
    'Windows paths': winPaths,
    'Unix paths': unixPaths,
    'MAC addresses': macs,
    'YARA rule names': yara,
  } as Record<string, string[]>;
});

function defang(v: string) {
  return v.replace(/\./g, '[.]').replace(/^http/i, 'hxxp').replace(/:\/\//g, '[://]');
}
function render(list: string[]) {
  return (defangOut.value ? list.map(defang) : list);
}
const nonEmpty = computed(() => Object.entries(ioc.value ?? {}).filter(([, v]) => v.length));

function exportText() {
  return nonEmpty.value.map(([k, v]) => `# ${k}\n${render(v).join('\n')}`).join('\n\n');
}
function exportCsv() {
  const rows = ['category,value'];
  for (const [k, v] of nonEmpty.value) {
    for (const x of render(v)) {
      rows.push(`"${k}","${x.replace(/"/g, '""')}"`);
    }
  }
  return rows.join('\n');
}
function exportJson() {
  const o: Record<string, string[]> = {};
  for (const [k, v] of nonEmpty.value) {
    o[k] = render(v);
  }
  return JSON.stringify(o, null, 2);
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Text is parsed locally. Nothing is uploaded.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Paste text (logs, report, email, malware analysis…)" multiline :rows="8" monospace />
      <div class="opts">
        <n-checkbox v-model:checked="defangOut">
          Defang output ([.] and hxxp)
        </n-checkbox>
      </div>
    </c-card>

    <template v-if="ioc">
      <c-card v-if="!nonEmpty.length" mt-4>
        <div class="muted">
          No indicators found.
        </div>
      </c-card>
      <c-card v-for="[cat, list] in nonEmpty" :key="cat" mt-3 :title="`${cat} (${list.length})`">
        <c-button size="small" variant="text" mb-2 @click="copy(render(list).join('\n'), { notificationMessage: `${cat} copied` })">
          Copy this category
        </c-button>
        <pre class="out">{{ render(list).join('\n') }}</pre>
      </c-card>

      <c-card v-if="nonEmpty.length" mt-3 title="Export all">
        <div class="acts">
          <c-button size="small" @click="copy(exportText(), { notificationMessage: 'Text copied' })">
            Copy as text
          </c-button>
          <c-button size="small" @click="copy(exportCsv(), { notificationMessage: 'CSV copied' })">
            Copy as CSV
          </c-button>
          <c-button size="small" @click="copy(exportJson(), { notificationMessage: 'JSON copied' })">
            Copy as JSON
          </c-button>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.opts { margin-top: 12px; }
.muted { color: #6f9f9b; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 280px; overflow: auto; }
.acts { display: flex; gap: 10px; flex-wrap: wrap; }
</style>
