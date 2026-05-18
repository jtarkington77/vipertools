<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStorage } from '@vueuse/core';
import { networkApi } from '@/utils/network-utils-api';

// Representative curated list of common disposable-email domains. (Not the full
// public 500-entry list — embedding the entire dataset would bloat the bundle;
// this covers the most prevalent providers.)
const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.info', 'sharklasers.com', '10minutemail.com', '10minutemail.net', 'tempmail.com', 'temp-mail.org', 'tempmailo.com', 'throwawaymail.com', 'yopmail.com', 'yopmail.fr', 'getnada.com', 'nada.email', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'trashmail.com', 'trashmail.de', 'mailnesia.com', 'mohmal.com', 'tempr.email', 'discard.email', 'spamgourmet.com', 'mailcatch.com', 'mintemail.com', 'emailondeck.com', 'tempinbox.com', 'inboxbear.com', 'mailtemp.net', 'tmpmail.org', 'tmpmail.net', 'burnermail.io', 'anonaddy.com', 'anonaddy.me', 'simplelogin.io', 'relay.firefox.com', 'mozmail.com', 'duck.com', 'spam4.me', 'grr.la', 'pokemail.net', 'fakemail.net', 'mailsac.com', 'easytrashmail.com', 'tempemail.co', 'wegwerfmail.de', 'jetable.org', 'mytemp.email', 'cs.email', 'moakt.com', 'tafmail.com', 'emltmp.com', 'luxusmail.org', 'vmani.com',
]);
const FREE = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com', 'aol.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.de', 'gmx.net', 'mail.com', 'zoho.com', 'yandex.com', 'yandex.ru', 'tutanota.com', 'tuta.io', 'fastmail.com', 'hey.com', 'qq.com', '163.com', '126.com', 'web.de',
]);

const hibpKey = useStorage('vipertools-hibp-key', '');
const showHibpSettings = ref(false);
const hasHibpKey = computed(() => hibpKey.value.trim().length > 0);

const email = ref('');
const loading = ref(false);
const error = ref('');
const mx = ref<any>(null);
const spf = ref<any>(null);
const hibp = ref<{ state: 'ok' | 'none' | 'error'; breaches?: any[]; msg?: string } | null>(null);
const backendNote = ref('');

const parsed = computed(() => {
  const e = email.value.trim().toLowerCase();
  if (!e) {
    return null;
  }
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
  const domain = valid ? e.split('@')[1] : '';
  return {
    valid,
    domain,
    disposable: DISPOSABLE.has(domain),
    free: FREE.has(domain),
    custom: valid && !FREE.has(domain) && !DISPOSABLE.has(domain),
  };
});

async function run() {
  error.value = '';
  backendNote.value = '';
  mx.value = spf.value = hibp.value = null;
  const p = parsed.value;
  if (!p || !p.valid) {
    error.value = 'Enter a valid email address.';
    return;
  }
  loading.value = true;
  const fails: string[] = [];
  await Promise.all([
    networkApi('/dns', { domain: p.domain, type: 'MX' }).then(r => (mx.value = r)).catch(e => fails.push(`MX: ${e?.message ?? e}`)),
    networkApi('/dns', { domain: p.domain, type: 'TXT' }).then(r => (spf.value = r)).catch(e => fails.push(`SPF/TXT: ${e?.message ?? e}`)),
  ]);
  if (fails.length) {
    backendNote.value = `Backend DNS lookups unavailable in the current network-utils-ws build: ${fails.join(' · ')}`;
  }
  // HIBP breachedaccount requires the FULL email (k-anonymity not applicable)
  // AND an API key. Skip the call with a friendly prompt if no key is stored.
  if (!hasHibpKey.value) {
    hibp.value = { state: 'error', msg: 'No HIBP API key configured. Open "HIBP API key settings" below and add a key (get one at haveibeenpwned.com/API/Key) to run the breach check.' };
    showHibpSettings.value = true;
    loading.value = false;
    return;
  }
  try {
    const r = await fetch(`https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email.value.trim())}?truncateResponse=false`, {
      headers: {
        'Accept': 'application/json',
        // HIBP authenticates via the hibp-api-key header (its documented
        // scheme — not a standard Authorization bearer header).
        'hibp-api-key': hibpKey.value.trim(),
      },
    });
    if (r.status === 404) {
      hibp.value = { state: 'none' };
    }
    else if (r.ok) {
      hibp.value = { state: 'ok', breaches: await r.json() };
    }
    else if (r.status === 401) {
      hibp.value = { state: 'error', msg: 'HIBP rejected the request (HTTP 401) — the stored API key is missing or invalid. Check it in "HIBP API key settings" below.' };
    }
    else {
      hibp.value = { state: 'error', msg: `HIBP returned HTTP ${r.status}.` };
    }
  }
  catch (e: any) {
    hibp.value = { state: 'error', msg: `HIBP request blocked (CORS) or failed: ${e?.message ?? e}. Browsers cannot call the HIBP API directly — use the manual link below.` };
  }
  loading.value = false;
}
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy note" mb-3>
      Format/disposable/provider checks are local. MX/SPF use the self-hosted network backend.
      The HIBP breach check sends the <strong>full email address to haveibeenpwned.com</strong> — its email API
      requires the complete address, so k-anonymity does <em>not</em> apply here (unlike the password breach checker).
    </c-alert>

    <c-card>
      <div class="row">
        <c-input-text v-model:value="email" label="Email address" placeholder="user@example.com" class="grow" @keyup.enter="run" />
        <c-button :disabled="loading" @click="run">
          {{ loading ? 'Checking…' : 'Check' }}
        </c-button>
      </div>
      <c-alert v-if="error" type="error" mt-2>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="parsed && parsed.valid">
      <c-card mt-4 title="Classification">
        <table class="kv">
          <tbody>
            <tr><td>Format</td><td class="mono ok">valid</td></tr>
            <tr><td>Domain</td><td class="mono">{{ parsed.domain }}</td></tr>
            <tr><td>Disposable</td><td :class="parsed.disposable ? 'bad' : 'ok'">{{ parsed.disposable ? 'YES — temporary/throwaway provider' : 'no' }}</td></tr>
            <tr><td>Provider type</td><td>{{ parsed.free ? 'Free webmail provider' : parsed.custom ? 'Custom / corporate domain' : '—' }}</td></tr>
          </tbody>
        </table>
      </c-card>

      <c-alert v-if="backendNote" type="warning" title="Backend limitation" mt-3>
        {{ backendNote }}
      </c-alert>

      <c-card mt-3 title="MX records">
        <pre v-if="mx" class="out">{{ typeof mx === 'string' ? mx : JSON.stringify(mx, null, 2) }}</pre>
        <div v-else class="muted">
          Unavailable.
        </div>
      </c-card>
      <c-card mt-3 title="SPF / TXT records">
        <pre v-if="spf" class="out">{{ typeof spf === 'string' ? spf : JSON.stringify(spf, null, 2) }}</pre>
        <div v-else class="muted">
          Unavailable.
        </div>
      </c-card>

      <c-card mt-3 class="settings">
        <div class="shead" @click="showHibpSettings = !showHibpSettings">
          <icon-mdi-cog /> <span>HIBP API key settings</span>
          <span class="state">{{ hasHibpKey ? 'configured' : 'not set' }}</span>
        </div>
        <div v-if="showHibpSettings || !hasHibpKey" class="sbody">
          <c-input-text v-model:value="hibpKey" label="HIBP API key" type="password" placeholder="Stored only in your browser localStorage" />
          <p class="hint">
            The Have I Been Pwned breach API requires a paid API key.
            Get one at <c-link href="https://haveibeenpwned.com/API/Key" target="_blank">
              haveibeenpwned.com/API/Key
            </c-link>. Stored at <code>vipertools-hibp-key</code>; sent only to haveibeenpwned.com (never to any ViperTools backend).
            The <strong>full email address</strong> is sent to HIBP — k-anonymity does not apply to email breach checks.
          </p>
        </div>
      </c-card>

      <c-card mt-3 title="Have I Been Pwned">
        <div v-if="!hibp" class="muted">
          {{ hasHibpKey ? 'Run a check.' : 'Add a HIBP API key above, then run a check.' }}
        </div>
        <div v-else-if="hibp.state === 'none'" class="ok">
          ✓ No breaches found for this address in HIBP.
        </div>
        <div v-else-if="hibp.state === 'ok'">
          <div class="bad">
            ✗ Found in {{ hibp.breaches!.length }} breach(es):
          </div>
          <ul class="breaches">
            <li v-for="(b, i) in hibp.breaches" :key="i">
              <strong>{{ b.Name }}</strong> — {{ b.BreachDate }} ({{ (b.DataClasses || []).join(', ') }})
            </li>
          </ul>
        </div>
        <div v-else class="muted">
          {{ hibp.msg }}
        </div>
      </c-card>

      <c-card mt-3 title="Deeper investigation">
        <div class="links">
          <c-link :href="`https://hunter.io/email-verifier/${encodeURIComponent(email.trim())}`" target="_blank">
            Hunter.io
          </c-link>
          <c-link :href="`https://emailrep.io/${encodeURIComponent(email.trim())}`" target="_blank">
            EmailRep.io
          </c-link>
          <c-link :href="`https://haveibeenpwned.com/account/${encodeURIComponent(email.trim())}`" target="_blank">
            HIBP (manual)
          </c-link>
        </div>
      </c-card>
    </template>
    <c-card v-else-if="parsed && !parsed.valid" mt-4>
      <div class="bad">
        Invalid email format.
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 800px; margin: 0 auto; width: 100%; }
.row { display: flex; gap: 10px; align-items: flex-end; }
.grow { flex: 1; }
.muted { color: #6f9f9b; }
.ok { color: #1fbf75; }
.bad { color: #ff5c7c; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; }
.kv td:first-child { color: #6f9f9b; width: 32%; }
.mono { font-family: 'Courier New', monospace; }
.breaches { margin: 8px 0 0; padding-left: 18px; color: #e0f0f0; line-height: 1.6; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 220px; overflow: auto; }
.links { display: flex; gap: 18px; flex-wrap: wrap; }
.shead { display: flex; align-items: center; gap: 8px; cursor: pointer; color: #00d4c8; font-family: 'Courier New', monospace; }
.shead .state { margin-left: auto; color: #6f9f9b; font-size: 12px; }
.sbody { margin-top: 12px; }
.hint { color: #6f9f9b; font-size: 12px; margin-top: 6px; line-height: 1.5; }
.hint code { background: #020d0d; padding: 1px 5px; border-radius: 3px; color: #00d4c8; font-family: 'Courier New', monospace; }
</style>
