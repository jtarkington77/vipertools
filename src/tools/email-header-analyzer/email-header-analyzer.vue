<script setup lang="ts">
import { computed, ref } from 'vue';

const raw = ref('');

function unfold(text: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of lines) {
    if (/^\s/.test(line) && out.length) {
      out[out.length - 1] += ` ${line.trim()}`;
    }
    else {
      out.push(line);
    }
  }
  return out;
}
function headerVal(headers: [string, string][], name: string): string {
  const h = headers.find(([k]) => k.toLowerCase() === name.toLowerCase());
  return h ? h[1].trim() : '';
}

const analysis = computed(() => {
  const text = raw.value.trim();
  if (!text) {
    return null;
  }
  const headers: [string, string][] = [];
  for (const line of unfold(text)) {
    const m = line.match(/^([!-9;-~]+):\s?(.*)$/);
    if (m) {
      headers.push([m[1], m[2]]);
    }
    else if (line.trim() === '') {
      break;
    }
  }

  const from = headerVal(headers, 'From');
  const replyTo = headerVal(headers, 'Reply-To');
  const returnPath = headerVal(headers, 'Return-Path');
  const subject = headerVal(headers, 'Subject');
  const date = headerVal(headers, 'Date');
  const msgId = headerVal(headers, 'Message-ID');
  const xMailer = headerVal(headers, 'X-Mailer') || headerVal(headers, 'User-Agent');
  const authResults = headers.filter(([k]) => k.toLowerCase() === 'authentication-results').map(h => h[1]).join(' ');

  const received = headers.filter(([k]) => k.toLowerCase() === 'received').map(h => h[1]);
  const hops = received.slice().reverse().map((r, i) => {
    const fromM = r.match(/from\s+([^\s;]+)/i);
    const byM = r.match(/by\s+([^\s;]+)/i);
    const dM = r.match(/;\s*(.+)$/);
    const ipM = r.match(/\[?(\d{1,3}(?:\.\d{1,3}){3})\]?/);
    return {
      n: i + 1,
      from: fromM?.[1] ?? '?',
      by: byM?.[1] ?? '?',
      ip: ipM?.[1] ?? '',
      time: dM ? dM[1].trim() : '',
      ts: dM ? Date.parse(dM[1].trim()) : Number.NaN,
    };
  });

  const authState = (re: RegExp) => {
    const m = authResults.match(re);
    return m ? m[1].toLowerCase() : (new RegExp(re.source.split('=')[0]).test(authResults) ? 'unknown' : 'absent');
  };
  const spf = authState(/spf=(\w+)/i);
  const dkim = authState(/dkim=(\w+)/i);
  const dmarc = authState(/dmarc=(\w+)/i);

  const fromDomain = (from.match(/@([^\s>]+)/) ?? [])[1]?.toLowerCase() ?? '';
  const replyDomain = (replyTo.match(/@([^\s>]+)/) ?? [])[1]?.toLowerCase() ?? '';

  const flags: { level: 'high' | 'med'; msg: string }[] = [];
  if (replyTo && replyDomain && replyDomain !== fromDomain) {
    flags.push({ level: 'high', msg: `Reply-To domain (${replyDomain}) differs from From domain (${fromDomain})` });
  }
  if (returnPath && fromDomain && !returnPath.toLowerCase().includes(fromDomain)) {
    flags.push({ level: 'med', msg: 'Return-Path does not match the From domain' });
  }
  if (spf === 'fail' || spf === 'softfail') {
    flags.push({ level: 'high', msg: `SPF ${spf}` });
  }
  if (dkim === 'fail') {
    flags.push({ level: 'high', msg: 'DKIM fail' });
  }
  if (dmarc === 'fail') {
    flags.push({ level: 'high', msg: 'DMARC fail' });
  }
  if (spf === 'absent' && dkim === 'absent' && dmarc === 'absent') {
    flags.push({ level: 'med', msg: 'No Authentication-Results (SPF/DKIM/DMARC) present' });
  }
  if (!xMailer) {
    flags.push({ level: 'med', msg: 'Missing X-Mailer / User-Agent header' });
  }
  if (!msgId) {
    flags.push({ level: 'med', msg: 'Missing Message-ID header' });
  }
  for (let i = 1; i < hops.length; i++) {
    if (!Number.isNaN(hops[i].ts) && !Number.isNaN(hops[i - 1].ts) && hops[i].ts < hops[i - 1].ts - 60000) {
      flags.push({ level: 'med', msg: `Timestamp goes backwards between hop ${i} and ${i + 1} (clock skew or forged Received)` });
      break;
    }
  }

  const highs = flags.filter(f => f.level === 'high').length;
  const risk = highs >= 1 ? 'High' : flags.length >= 2 ? 'Medium' : 'Low';

  const xHeaders = headers.filter(([k]) => /^x-/i.test(k));

  return {
    from, replyTo, returnPath, subject, date, msgId, xMailer,
    spf, dkim, dmarc, hops, flags, risk, xHeaders,
  };
});

function authColor(s: string) {
  return s === 'pass' ? '#1fbf75' : (s === 'fail' || s === 'softfail') ? '#ff5c7c' : '#f5a623';
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="100% client-side" mb-3>
      Headers are parsed in your browser only. Nothing is uploaded.
    </c-alert>

    <c-card>
      <c-input-text v-model:value="raw" label="Raw email headers" multiline :rows="9" monospace placeholder="Paste full headers (Received:, From:, Authentication-Results:, …)" />
    </c-card>

    <template v-if="analysis">
      <c-card mt-4 class="riskcard" :class="analysis.risk.toLowerCase()" :title="`Phishing risk: ${analysis.risk}`">
        <ul v-if="analysis.flags.length" class="flags">
          <li v-for="(f, i) in analysis.flags" :key="i" :class="f.level">
            {{ f.level === 'high' ? '●' : '○' }} {{ f.msg }}
          </li>
        </ul>
        <div v-else class="muted">
          No anomalies detected. Always corroborate independently.
        </div>
      </c-card>

      <c-card mt-3 title="Sender">
        <table class="kv">
          <tbody>
            <tr><td>From</td><td class="mono">{{ analysis.from || '—' }}</td></tr>
            <tr><td>Reply-To</td><td class="mono">{{ analysis.replyTo || '—' }}</td></tr>
            <tr><td>Return-Path</td><td class="mono">{{ analysis.returnPath || '—' }}</td></tr>
            <tr><td>Subject</td><td class="mono">{{ analysis.subject || '—' }}</td></tr>
            <tr><td>Date</td><td class="mono">{{ analysis.date || '—' }}</td></tr>
            <tr><td>Message-ID</td><td class="mono">{{ analysis.msgId || '—' }}</td></tr>
            <tr><td>X-Mailer</td><td class="mono">{{ analysis.xMailer || '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-card mt-3 title="Authentication">
        <div class="auth">
          <span class="abox" :style="{ borderColor: authColor(analysis.spf), color: authColor(analysis.spf) }">SPF: {{ analysis.spf }}</span>
          <span class="abox" :style="{ borderColor: authColor(analysis.dkim), color: authColor(analysis.dkim) }">DKIM: {{ analysis.dkim }}</span>
          <span class="abox" :style="{ borderColor: authColor(analysis.dmarc), color: authColor(analysis.dmarc) }">DMARC: {{ analysis.dmarc }}</span>
        </div>
      </c-card>

      <c-card mt-3 :title="`Routing path (${analysis.hops.length} hop(s))`">
        <div v-for="h in analysis.hops" :key="h.n" class="hop">
          <span class="hn">{{ h.n }}</span>
          <div class="hbody">
            <div><span class="hk">from</span> <span class="mono">{{ h.from }}</span> <span v-if="h.ip" class="mono ip">[{{ h.ip }}]</span></div>
            <div><span class="hk">by</span> <span class="mono">{{ h.by }}</span></div>
            <div v-if="h.time" class="htime">
              {{ h.time }}
            </div>
          </div>
        </div>
      </c-card>

      <c-card v-if="analysis.xHeaders.length" mt-3 title="X-Headers">
        <table class="kv">
          <tbody>
            <tr v-for="(x, i) in analysis.xHeaders" :key="i"><td class="mono xk">{{ x[0] }}</td><td class="mono">{{ x[1] }}</td></tr>
          </tbody>
        </table>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.riskcard.high { border-color: #ff5c7c !important; }
.riskcard.medium { border-color: #f5a623 !important; }
.riskcard.low { border-color: #1fbf75 !important; }
.flags { margin: 0; padding-left: 18px; line-height: 1.7; }
.flags li.high { color: #ff5c7c; }
.flags li.med { color: #f5a623; }
.muted { color: #6f9f9b; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #6f9f9b; width: 22%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
.xk { color: #6f9f9b !important; }
.auth { display: flex; gap: 12px; flex-wrap: wrap; }
.abox { font-family: 'Courier New', monospace; font-size: 13px; padding: 4px 12px; border: 1px solid; border-radius: 4px; }
.hop { display: flex; gap: 12px; padding: 8px 0; border-bottom: 1px solid #082b2b; }
.hn { width: 26px; height: 26px; border-radius: 50%; background: #00d4c8; color: #041a1a; display: flex; align-items: center; justify-content: center; font-weight: 700; font-family: 'Courier New', monospace; flex: none; }
.hbody { font-size: 13px; }
.hk { color: #6f9f9b; }
.ip { color: #f5a623; }
.htime { color: #6f9f9b; font-size: 12px; margin-top: 2px; }
</style>
