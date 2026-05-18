<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const single = ref('');
const emailBody = ref('');

const BAD_TLDS = ['zip', 'mov', 'top', 'xyz', 'gq', 'ml', 'cf', 'tk', 'ga', 'work', 'click', 'link', 'country', 'kim', 'science', 'party', 'review', 'loan', 'date', 'racing', 'win', 'bid', 'stream', 'cam', 'rest', 'fit', 'cyou', 'sbs'];
const TOP_DOMAINS = ['google', 'facebook', 'youtube', 'amazon', 'apple', 'microsoft', 'paypal', 'netflix', 'instagram', 'linkedin', 'twitter', 'github', 'dropbox', 'adobe', 'office365', 'outlook', 'gmail', 'yahoo', 'bankofamerica', 'wellsfargo', 'chase', 'coinbase', 'binance', 'whatsapp', 'spotify', 'steam'];
const SUS_WORDS = ['login', 'verify', 'update', 'secure', 'account', 'banking', 'confirm', 'signin', 'password', 'webscr', 'unlock', 'suspend', 'invoice', 'wallet'];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) {
    d[0][j] = j;
  }
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[m][n];
}

function analyze(rawUrl: string) {
  const flags: { level: 'high' | 'med'; msg: string }[] = [];
  let u: URL | null = null;
  try {
    u = new URL(rawUrl.includes('://') ? rawUrl : `http://${rawUrl}`);
  }
  catch {
    return { url: rawUrl, valid: false, flags: [{ level: 'high' as const, msg: 'Not a parseable URL' }], parts: null, score: 'High' as const };
  }
  const host = u.hostname;
  const labels = host.split('.');
  const tld = labels[labels.length - 1]?.toLowerCase();
  const sld = labels[labels.length - 2]?.toLowerCase() ?? '';

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    flags.push({ level: 'high', msg: 'IP address used as hostname' });
  }
  if (BAD_TLDS.includes(tld)) {
    flags.push({ level: 'high', msg: `High-abuse TLD ".${tld}"` });
  }
  if (labels.length >= 5) {
    flags.push({ level: 'med', msg: `Excessive subdomains (${labels.length} labels)` });
  }
  if (/[^ -~]/.test(host) || /xn--/.test(host)) {
    flags.push({ level: 'high', msg: 'Non-ASCII / punycode (possible homograph attack)' });
  }
  if (rawUrl.length > 100) {
    flags.push({ level: 'med', msg: `Excessive URL length (${rawUrl.length} chars)` });
  }
  for (const t of TOP_DOMAINS) {
    const d = levenshtein(sld, t);
    if (d > 0 && d <= 2 && sld !== t) {
      flags.push({ level: 'high', msg: `Possible typosquat of "${t}" (edit distance ${d})` });
      break;
    }
  }
  const pathl = (u.pathname + u.search).toLowerCase();
  const hits = SUS_WORDS.filter(w => pathl.includes(w));
  if (hits.length) {
    flags.push({ level: 'med', msg: `Suspicious keyword(s) in path: ${hits.join(', ')}` });
  }
  if (u.username || u.password) {
    flags.push({ level: 'high', msg: 'Embedded credentials in URL (user:pass@)' });
  }
  if (u.protocol === 'http:') {
    flags.push({ level: 'med', msg: 'Plain HTTP (no TLS)' });
  }

  const high = flags.filter(f => f.level === 'high').length;
  const score = high >= 1 ? 'High' : flags.length >= 2 ? 'Medium' : flags.length ? 'Low' : 'Low';
  return {
    url: rawUrl,
    valid: true,
    parts: {
      scheme: u.protocol.replace(':', ''),
      host,
      port: u.port || '(default)',
      path: u.pathname || '/',
      query: u.search || '—',
      fragment: u.hash || '—',
    },
    flags,
    score: score as 'Low' | 'Medium' | 'High',
  };
}

const singleResult = computed(() => (single.value.trim() ? analyze(single.value.trim()) : null));

function defang(s: string) {
  return s.replace(/\./g, '[.]').replace(/https?:\/\//gi, m => m.replace('://', '[://]')).replace(/^http/i, 'hxxp');
}
const defanged = computed(() => (single.value.trim() ? defang(single.value.trim()) : ''));

const extracted = computed(() => {
  if (!emailBody.value.trim()) {
    return [];
  }
  const set = new Set<string>();
  const re = /\bhttps?:\/\/[^\s"'<>\])]+/gi;
  let m;
  // eslint-disable-next-line no-cond-assign
  while ((m = re.exec(emailBody.value)) !== null) {
    set.add(m[0].replace(/[.,;]+$/, ''));
  }
  // href="..."
  const hre = /href\s*=\s*["']([^"']+)["']/gi;
  // eslint-disable-next-line no-cond-assign
  while ((m = hre.exec(emailBody.value)) !== null) {
    if (/^https?:/i.test(m[1])) {
      set.add(m[1]);
    }
  }
  return [...set].map(analyze);
});

const VT = (u: string) => `https://www.virustotal.com/gui/search/${encodeURIComponent(u)}`;
const URLSCAN = (u: string) => `https://urlscan.io/search/#${encodeURIComponent(u)}`;
const GSB = () => 'https://transparencyreport.google.com/safe-browsing/search';
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side — URL is never fetched" mb-3>
      The URL is parsed and scored locally. ViperTools never requests the URL. Reputation links open in a new tab.
    </c-alert>

    <n-tabs type="line" animated>
      <n-tab-pane name="single" tab="Single URL">
        <c-card>
          <c-input-text v-model:value="single" label="URL to analyze" placeholder="https://example.com/login" />
        </c-card>

        <template v-if="singleResult">
          <c-card mt-4 class="scorecard" :class="singleResult.score.toLowerCase()" :title="`Risk: ${singleResult.score}`">
            <ul v-if="singleResult.flags.length" class="flags">
              <li v-for="(f, i) in singleResult.flags" :key="i" :class="f.level">
                {{ f.level === 'high' ? '●' : '○' }} {{ f.msg }}
              </li>
            </ul>
            <div v-else class="muted">
              No suspicious indicators detected (still verify independently).
            </div>
          </c-card>

          <c-card v-if="singleResult.parts" mt-3 title="URL components">
            <table class="kv">
              <tbody>
                <tr><td>Scheme</td><td class="mono">{{ singleResult.parts.scheme }}</td></tr>
                <tr><td>Host</td><td class="mono">{{ singleResult.parts.host }}</td></tr>
                <tr><td>Port</td><td class="mono">{{ singleResult.parts.port }}</td></tr>
                <tr><td>Path</td><td class="mono">{{ singleResult.parts.path }}</td></tr>
                <tr><td>Query</td><td class="mono">{{ singleResult.parts.query }}</td></tr>
                <tr><td>Fragment</td><td class="mono">{{ singleResult.parts.fragment }}</td></tr>
              </tbody>
            </table>
          </c-card>

          <c-card mt-3 title="Defanged (safe to share)">
            <code class="defang">{{ defanged }}</code>
            <c-button size="small" mt-2 @click="copy(defanged, { notificationMessage: 'Defanged URL copied' })">
              Copy defanged
            </c-button>
          </c-card>

          <c-card mt-3 title="Open reputation lookups (new tab)">
            <div class="reps">
              <c-link :href="VT(single)" target="_blank">
                VirusTotal
              </c-link>
              <c-link :href="URLSCAN(single)" target="_blank">
                URLScan.io
              </c-link>
              <c-link :href="GSB()" target="_blank">
                Google Safe Browsing
              </c-link>
            </div>
          </c-card>
        </template>
      </n-tab-pane>

      <n-tab-pane name="email" tab="Email Link Extractor">
        <c-card>
          <c-input-text v-model:value="emailBody" label="Raw email body / HTML" multiline :rows="8" monospace placeholder="Paste the email source or HTML…" />
        </c-card>
        <c-card v-if="extracted.length" mt-4 :title="`${extracted.length} link(s) found`">
          <div v-for="(r, i) in extracted" :key="i" class="elink" :class="r.score.toLowerCase()">
            <div class="ehead">
              <span class="badge" :class="r.score.toLowerCase()">{{ r.score }}</span>
              <code class="eurl">{{ r.url }}</code>
              <c-button size="small" variant="text" circle @click="copy(r.url, { notificationMessage: 'URL copied' })">
                <icon-mdi-content-copy />
              </c-button>
            </div>
            <ul v-if="r.flags.length" class="flags">
              <li v-for="(f, j) in r.flags" :key="j" :class="f.level">
                {{ f.msg }}
              </li>
            </ul>
          </div>
        </c-card>
        <c-card v-else-if="emailBody.trim()" mt-4>
          <div class="muted">
            No http(s) links found in the supplied content.
          </div>
        </c-card>
      </n-tab-pane>
    </n-tabs>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.scorecard.high { border-color: #ff5c7c !important; }
.scorecard.medium { border-color: #f5a623 !important; }
.scorecard.low { border-color: #1fbf75 !important; }
.flags { margin: 0; padding-left: 18px; line-height: 1.7; }
.flags li.high { color: #ff5c7c; }
.flags li.med { color: #f5a623; }
.muted { color: #6f9f9b; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 25%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
.defang { display: block; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 8px 10px; color: #f5a623; font-family: 'Courier New', monospace; word-break: break-all; }
.reps { display: flex; gap: 18px; flex-wrap: wrap; }
.elink { padding: 10px 0; border-bottom: 1px solid #082b2b; }
.ehead { display: flex; align-items: center; gap: 10px; }
.eurl { flex: 1; color: #e0f0f0; font-family: 'Courier New', monospace; font-size: 13px; word-break: break-all; }
.badge { font-size: 11px; font-family: 'Courier New', monospace; padding: 1px 8px; border-radius: 999px; flex: none; }
.badge.high { color: #ff5c7c; border: 1px solid #ff5c7c; }
.badge.medium { color: #f5a623; border: 1px solid #f5a623; }
.badge.low { color: #1fbf75; border: 1px solid #1fbf75; }
</style>
