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
const vendorUrl = ref('');
const vendorTarget = ref('');
const vendorResult = ref('');
const vendorLoading = ref(false);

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

async function vendorLookup() {
  vendorResult.value = '';
  error.value = '';
  if (!vendorUrl.value.trim()) {
    error.value = 'Provide the official checksums file URL.';
    return;
  }
  vendorLoading.value = true;
  try {
    const res = await fetch(vendorUrl.value.trim());
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const text = await res.text();
    const target = vendorTarget.value.trim().toLowerCase();
    const lines = text.split(/\r?\n/).filter(Boolean);
    const line = lines.find(l => !target || l.toLowerCase().includes(target));
    if (!line) {
      vendorResult.value = `No entry found${target ? ` for "${vendorTarget.value}"` : ''} in the checksums file.`;
      return;
    }
    const hashInLine = line.match(/\b[a-f0-9]{32,128}\b/i)?.[0]?.toLowerCase();
    if (!hashInLine) {
      vendorResult.value = `Found line but no hash: ${line}`;
      return;
    }
    const match = Object.entries(hashes.value).find(([, v]) => v.toLowerCase() === hashInLine);
    vendorResult.value = match
      ? `✓ MATCH — file ${hashes.value ? 'matches' : ''} vendor ${match[0]} (${hashInLine.slice(0, 16)}…)`
      : `✗ NO MATCH — vendor hash ${hashInLine.slice(0, 16)}… does not match this file`;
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
      <c-input-text v-model:value="vendorUrl" label="Official checksums file URL" placeholder="https://example.com/SHA256SUMS" mb-2 />
      <c-input-text v-model:value="vendorTarget" label="Filename to match (optional)" placeholder="myapp-1.2.3-linux-amd64.tar.gz" mb-2 />
      <c-button :disabled="vendorLoading" @click="vendorLookup">
        {{ vendorLoading ? 'Fetching…' : 'Fetch &amp; compare' }}
      </c-button>
      <div v-if="vendorResult" class="verdict" :class="vendorResult.startsWith('✓') ? 'ok' : vendorResult.startsWith('✗') ? 'bad' : ''" mt-3>
        {{ vendorResult }}
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.fn { margin-top: 10px; color: #00d4c8; font-family: 'Courier New', monospace; }
.muted { color: #6f9f9b; margin-top: 8px; }
.hrow { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.halgo { width: 110px; flex: none; color: #00d4c8; font-family: 'Courier New', monospace; }
.hval { flex: 1; color: #e0f0f0; font-family: 'Courier New', monospace; word-break: break-all; font-size: 13px; }
.cmp { margin-top: 10px; }
.verdict { margin-top: 8px; font-family: 'Courier New', monospace; font-weight: 700; padding: 8px 12px; border-radius: 4px; }
.verdict.ok { color: #041a1a; background: #1fbf75; }
.verdict.bad { color: #fff; background: #ff5c7c; }
</style>
