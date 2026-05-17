<script setup lang="ts">
import { computed, ref } from 'vue';
import { pki } from 'node-forge';

const pem = ref('');
const error = ref('');

function dn(o: any[]) {
  return o.map(a => `${a.shortName || a.name}=${a.value}`).join(', ');
}

const chain = computed(() => {
  error.value = '';
  const text = pem.value.trim();
  if (!text) {
    return null;
  }
  const blocks = text.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);
  if (!blocks || blocks.length === 0) {
    error.value = 'No PEM certificates found.';
    return null;
  }
  try {
    const certs = blocks.map(b => pki.certificateFromPem(b));
    const now = Date.now();
    return certs.map((c, i) => {
      const next = certs[i + 1];
      const issuerMatches = next ? dn(c.issuer.attributes) === dn(next.subject.attributes) : null;
      const selfSigned = dn(c.issuer.attributes) === dn(c.subject.attributes);
      const expired = c.validity.notAfter.getTime() < now;
      const notYet = c.validity.notBefore.getTime() > now;
      const issues: string[] = [];
      if (expired) {
        issues.push('Certificate is expired');
      }
      if (notYet) {
        issues.push('Certificate is not yet valid');
      }
      if (next && issuerMatches === false) {
        issues.push("Issuer does not match the next certificate's subject (broken chain order)");
      }

      // --- Cryptographic signature verification (node-forge) ---
      // caCert.verify(childCert) checks the child's signature against the CA's
      // public key. Per link: this cert must be signed by the NEXT cert; the
      // root must be self-signed.
      let sig: { state: string; label: string; color: string };
      try {
        if (next) {
          const ok = next.verify(c);
          sig = ok
            ? { state: 'valid', label: 'VALID SIGNATURE — signed by the next certificate', color: '#1fbf75' }
            : { state: 'invalid', label: 'INVALID SIGNATURE — not signed by the next certificate', color: '#ff5c7c' };
          if (!ok) {
            issues.push('Cryptographic signature does not verify against the next certificate');
          }
        }
        else if (selfSigned) {
          const ok = c.verify(c);
          sig = ok
            ? { state: 'valid', label: 'VALID SIGNATURE — self-signed root verifies', color: '#1fbf75' }
            : { state: 'invalid', label: 'INVALID SIGNATURE — self-signed root does not verify', color: '#ff5c7c' };
          if (!ok) {
            issues.push('Root self-signature does not verify');
          }
        }
        else {
          sig = { state: 'noissuer', label: 'Issuer certificate not present in the provided chain — cannot verify signature', color: '#f5a623' };
        }
      }
      catch (e: any) {
        sig = { state: 'unsupported', label: `Signature not verifiable by node-forge (${e?.message ?? 'unsupported key/algorithm, e.g. ECDSA/EdDSA'})`, color: '#f5a623' };
      }

      return {
        idx: i,
        role: i === 0 ? (selfSigned ? 'Leaf (self-signed)' : 'Leaf') : (next ? 'Intermediate' : (selfSigned ? 'Root (self-signed)' : 'Top')),
        subject: dn(c.subject.attributes),
        issuer: dn(c.issuer.attributes),
        from: c.validity.notBefore.toISOString().slice(0, 10),
        to: c.validity.notAfter.toISOString().slice(0, 10),
        issuerMatches,
        sig,
        issues,
        ok: issues.length === 0,
      };
    });
  }
  catch (e: any) {
    error.value = `Parse error: ${e?.message ?? e}`;
    return null;
  }
});

const allOk = computed(() => chain.value?.every(c => c.ok) ?? false);
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Parsed and validated entirely client-side with node-forge.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="pem" label="Certificate chain (concatenated PEM)" multiline :rows="9" monospace placeholder="Paste leaf, then intermediate(s), then root…" />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <c-card v-if="chain" mt-4 :class="allOk ? 'okcard' : 'badcard'" :title="`Chain — ${chain.length} certificate(s) — ${allOk ? 'VALID' : 'ISSUES FOUND'}`">
      <div v-for="c in chain" :key="c.idx" class="node">
        <div class="head">
          <span class="role" :style="{ background: c.ok ? '#1fbf75' : '#ff5c7c' }">{{ c.role }}</span>
          <span class="subj mono">{{ c.subject }}</span>
        </div>
        <div class="meta">
          Issuer: <span class="mono">{{ c.issuer }}</span>
        </div>
        <div class="meta">
          Valid: <span class="mono">{{ c.from }} → {{ c.to }}</span>
        </div>
        <div class="meta">
          DN linkage:
          <span class="mono">{{ c.issuerMatches === null ? 'n/a (top of chain)' : c.issuerMatches ? 'issuer matches next subject' : 'MISMATCH' }}</span>
        </div>
        <div class="sig" :style="{ color: c.sig.color, borderColor: c.sig.color }">
          🔏 {{ c.sig.label }}
        </div>
        <ul v-if="c.issues.length" class="iss">
          <li v-for="(x, i) in c.issues" :key="i">
            {{ x }}
          </li>
        </ul>
        <div v-if="c.idx < chain.length - 1" class="arrow">
          ↓ signed by
        </div>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.okcard { border-color: #1fbf75 !important; }
.badcard { border-color: #ff5c7c !important; }
.node { padding: 12px 0; border-bottom: 1px solid #082b2b; }
.head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.role { color: #041a1a; font-weight: 700; padding: 2px 10px; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; }
.subj { color: #00d4c8; }
.meta { color: #6f9f9b; font-size: 13px; margin-top: 5px; }
.mono { font-family: 'Courier New', monospace; }
.meta .mono { color: #e0f0f0; word-break: break-all; }
.sig { margin-top: 10px; font-family: 'Courier New', monospace; font-size: 13px; padding: 6px 10px; border: 1px solid; border-radius: 4px; display: inline-block; }
.iss { margin: 8px 0 0; padding-left: 18px; }
.iss li { color: #ff5c7c; }
.arrow { color: #6f9f9b; font-family: 'Courier New', monospace; margin-top: 10px; }
</style>
