<script setup lang="ts">
import { computed, ref } from 'vue';
import { md5, ripemd160, sha1, sha3, sha256, sha512 } from 'hash-wasm';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const fileName = ref('');
const loading = ref(false);
const error = ref('');
const hashes = ref<Record<string, string>>({});
const compareInput = ref('');

// Tab 2 — manual URL (existing functionality, unchanged)
const vendorUrl = ref('');
const vendorTarget = ref('');
const vendorResult = ref('');
const vendorLoading = ref(false);

// Tab 1 — software-name lookup
interface Software { label: string; url: (v: string) => string; hint: string }
const SOFTWARE: Record<string, Software> = {
  'Ubuntu': { label: 'Ubuntu', url: v => `https://releases.ubuntu.com/${v}/SHA256SUMS`, hint: 'version e.g. 24.04' },
  'Kali Linux': { label: 'Kali Linux', url: v => `https://cdimage.kali.org/kali-${v}/SHA256SUMS`, hint: 'version e.g. 2024.2' },
  'Debian': { label: 'Debian', url: v => `https://cdimage.debian.org/debian-cd/${v}/amd64/iso-cd/SHA256SUMS`, hint: 'version e.g. 12.5.0' },
  'Fedora': { label: 'Fedora', url: v => `https://download.fedoraproject.org/pub/fedora/linux/releases/${v}/Workstation/x86_64/iso/Fedora-Workstation-${v}-1.x86_64-CHECKSUM`, hint: 'version e.g. 40' },
  'Arch Linux': { label: 'Arch Linux', url: v => `https://archlinux.org/iso/${v}/sha256sums.txt`, hint: 'version e.g. 2024.06.01' },
  'Wireshark': { label: 'Wireshark', url: v => `https://www.wireshark.org/download/SIGNATURES-${v}.txt`, hint: 'version e.g. 4.2.5' },
  'Nmap': { label: 'Nmap', url: v => `https://nmap.org/dist/sigs/nmap-${v}.tar.bz2.digest.txt`, hint: 'version e.g. 7.95' },
  'Python': { label: 'Python', url: v => `https://www.python.org/ftp/python/${v}/`, hint: 'version e.g. 3.12.4 (per-file .asc; CORS likely)' },
  'Node.js': { label: 'Node.js', url: v => `https://nodejs.org/dist/v${v}/SHASUMS256.txt`, hint: 'version e.g. 20.14.0' },
  'Git for Windows': { label: 'Git for Windows', url: v => `https://github.com/git-for-windows/git/releases/download/v${v}.windows.1/sha256sums.txt`, hint: 'version e.g. 2.45.2' },
  '7-Zip': { label: '7-Zip', url: () => `https://www.7-zip.org/download.html`, hint: 'no machine-readable sums file — CORS likely' },
  'VLC': { label: 'VLC', url: v => `https://get.videolan.org/vlc/${v}/win64/`, hint: 'version e.g. 3.0.21' },
  'Firefox': { label: 'Firefox', url: v => `https://releases.mozilla.org/pub/firefox/releases/${v}/SHA256SUMS`, hint: 'version e.g. 127.0' },
  'OpenSSL': { label: 'OpenSSL', url: v => `https://www.openssl.org/source/openssl-${v}.tar.gz.sha256`, hint: 'version e.g. 3.3.1' },
};
const swOpts = Object.keys(SOFTWARE).map(k => ({ label: k, value: k }));
const swSel = ref('Ubuntu');
const swVersion = ref('');
const swFilename = ref('');
const swResult = ref('');
const swLoading = ref(false);

const ALGOS = ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'SHA3-256', 'RIPEMD-160'];

async function onFile(file: File) {
  error.value = '';
  hashes.value = {};
  fileName.value = file.name;
  loading.value = true;
  try {
    const buf = new Uint8Array(await file.arrayBuffer());
    const [m, s1, s256, s512, s3, r160] = await Promise.all([
      md5(buf), sha1(buf), sha256(buf), sha512(buf), sha3(buf, 256), ripemd160(buf),
    ]);
    hashes.value = { 'MD5': m, 'SHA-1': s1, 'SHA-256': s256, 'SHA-512': s512, 'SHA3-256': s3, 'RIPEMD-160': r160 };
  }
  catch (e: any) {
    error.value = `Hashing failed: ${e?.message ?? e}`;
  }
  finally {
    loading.value = false;
  }
}

function detectType(h: string): string {
  const len = h.trim().replace(/^0x/i, '').length;
  return ({ 32: 'MD5', 40: 'SHA-1 or RIPEMD-160', 56: 'SHA-224', 64: 'SHA-256 / SHA3-256', 96: 'SHA-384', 128: 'SHA-512' } as Record<number, string>)[len] ?? 'unknown';
}

const compareMatch = computed(() => {
  const c = compareInput.value.trim().toLowerCase().replace(/^0x/i, '');
  if (!c || !Object.keys(hashes.value).length) {
    return null;
  }
  const hit = Object.entries(hashes.value).find(([, v]) => v.toLowerCase() === c);
  return hit ? { match: true, algo: hit[0] } : { match: false, algo: '' };
});

// Find a hash in a checksums file body and compare it to the computed hashes.
function compareAgainstChecksums(text: string, filenameFilter: string): string {
  const target = filenameFilter.trim().toLowerCase();
  const lines = text.split(/\r?\n/).filter(Boolean);
  const line = lines.find(l => !target || l.toLowerCase().includes(target));
  if (!line) {
    return `No entry found${target ? ` for "${filenameFilter}"` : ''} in the checksums file.`;
  }
  const hashInLine = line.match(/\b[a-f0-9]{32,128}\b/i)?.[0]?.toLowerCase();
  if (!hashInLine) {
    return `Found a line but could not extract a hash from it:\n${line}`;
  }
  const match = Object.entries(hashes.value).find(([, v]) => v.toLowerCase() === hashInLine);
  return match
    ? `✓ PASS — file matches the published ${match[0]} hash (${hashInLine.slice(0, 16)}…)`
    : `✗ FAIL — published hash ${hashInLine.slice(0, 16)}… does not match any hash of this file`;
}

async function softwareLookup() {
  swResult.value = '';
  error.value = '';
  if (!Object.keys(hashes.value).length) {
    error.value = 'Hash a file first (drop a file above).';
    return;
  }
  if (!swVersion.value.trim()) {
    error.value = 'Enter the software version.';
    return;
  }
  const sw = SOFTWARE[swSel.value];
  const url = sw.url(swVersion.value.trim());
  swLoading.value = true;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${url}`);
    }
    const text = await res.text();
    swResult.value = compareAgainstChecksums(text, swFilename.value);
  }
  catch (e: any) {
    swResult.value = `⚠ Could not fetch the official checksums for ${sw.label} (${e?.message ?? e}). `
      + `Browsers usually block cross-origin requests (CORS) to vendor sites. `
      + `Open the checksums URL manually — ${url} — and paste it into the "Manual URL" tab instead.`;
  }
  finally {
    swLoading.value = false;
  }
}

async function vendorLookup() {
  vendorResult.value = '';
  error.value = '';
  if (!vendorUrl.value.trim()) {
    error.value = 'Provide the official checksums file URL.';
    return;
  }
  if (!Object.keys(hashes.value).length) {
    error.value = 'Hash a file first (drop a file above).';
    return;
  }
  vendorLoading.value = true;
  try {
    const res = await fetch(vendorUrl.value.trim());
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    vendorResult.value = compareAgainstChecksums(text, vendorTarget.value);
  }
  catch (e: any) {
    error.value = `Vendor fetch failed (CORS or network): ${e?.message ?? e}`;
  }
  finally {
    vendorLoading.value = false;
  }
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Files are hashed entirely in your browser via WebAssembly — nothing is uploaded.
    </c-alert>

    <c-card>
      <c-file-upload title="Drag &amp; drop a file here, or click to select" @file-upload="onFile" />
      <div v-if="fileName" class="fn">
        {{ fileName }}
      </div>
      <div v-if="loading" class="muted">
        Hashing…
      </div>
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="Object.keys(hashes).length" mt-4 title="Hashes">
      <div v-for="a in ALGOS" :key="a" class="hrow">
        <span class="halgo">{{ a }}</span>
        <code class="hval">{{ hashes[a] }}</code>
        <c-button size="small" variant="text" circle title="Copy" @click="copy(hashes[a], { notificationMessage: `${a} copied` })">
          <icon-mdi-content-copy />
        </c-button>
      </div>
    </c-card>

    <c-card v-if="Object.keys(hashes).length" mt-4 title="Compare with a known hash">
      <c-input-text v-model:value="compareInput" placeholder="Paste a hash to verify…" />
      <div v-if="compareInput" class="cmp">
        <span class="muted">Detected type: {{ detectType(compareInput) }}</span>
        <div v-if="compareMatch" class="verdict" :class="compareMatch.match ? 'ok' : 'bad'">
          {{ compareMatch.match ? `✓ MATCH — ${compareMatch.algo}` : '✗ NO MATCH against any generated hash' }}
        </div>
      </div>
    </c-card>

    <c-card v-if="Object.keys(hashes).length" mt-4 title="Vendor checksum lookup">
      <n-tabs type="line" animated>
        <n-tab-pane name="sw" tab="Software Name Lookup">
          <c-select v-model:value="swSel" :options="swOpts" label="Software" mb-2 />
          <div class="muted hint">
            {{ SOFTWARE[swSel].hint }}
          </div>
          <c-input-text v-model:value="swVersion" label="Version" placeholder="e.g. 24.04" mb-2 mt-2 />
          <c-input-text v-model:value="swFilename" label="Filename to match (optional)" placeholder="ubuntu-24.04-desktop-amd64.iso" mb-2 />
          <c-button :disabled="swLoading" @click="softwareLookup">
            {{ swLoading ? 'Fetching…' : 'Fetch official checksums &amp; compare' }}
          </c-button>
          <div v-if="swResult" class="verdict" :class="swResult.startsWith('✓') ? 'ok' : swResult.startsWith('✗') ? 'bad' : 'warn'" mt-3>
            {{ swResult }}
          </div>
        </n-tab-pane>

        <n-tab-pane name="url" tab="Manual URL">
          <c-input-text v-model:value="vendorUrl" label="Official checksums file URL" placeholder="https://example.com/SHA256SUMS" mb-2 />
          <c-input-text v-model:value="vendorTarget" label="Filename to match (optional)" placeholder="myapp-1.2.3-linux-amd64.tar.gz" mb-2 />
          <c-button :disabled="vendorLoading" @click="vendorLookup">
            {{ vendorLoading ? 'Fetching…' : 'Fetch &amp; compare' }}
          </c-button>
          <div v-if="vendorResult" class="verdict" :class="vendorResult.startsWith('✓') ? 'ok' : vendorResult.startsWith('✗') ? 'bad' : ''" mt-3>
            {{ vendorResult }}
          </div>
        </n-tab-pane>
      </n-tabs>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.fn { margin-top: 10px; color: #00d4c8; font-family: 'Courier New', monospace; }
.muted { color: #6f9f9b; margin-top: 8px; }
.hint { font-size: 12px; font-family: 'Courier New', monospace; }
.hrow { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.halgo { width: 110px; flex: none; color: #00d4c8; font-family: 'Courier New', monospace; }
.hval { flex: 1; color: #e0f0f0; font-family: 'Courier New', monospace; word-break: break-all; font-size: 13px; }
.cmp { margin-top: 10px; }
.verdict { margin-top: 8px; font-family: 'Courier New', monospace; font-weight: 700; padding: 8px 12px; border-radius: 4px; white-space: pre-wrap; word-break: break-word; }
.verdict.ok { color: #041a1a; background: #1fbf75; }
.verdict.bad { color: #fff; background: #ff5c7c; }
.verdict.warn { color: #041a1a; background: #f5a623; }
</style>
