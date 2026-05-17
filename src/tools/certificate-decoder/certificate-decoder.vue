<script setup lang="ts">
import { computed, ref } from 'vue';
import { asn1, md, pki, util } from 'node-forge';

const pem = ref('');
const error = ref('');
const showRaw = ref(false);

function attrs(o: any[]) {
  return o.map(a => `${a.shortName || a.name}=${a.value}`).join(', ');
}
function fp(der: string, algo: 'md5' | 'sha1' | 'sha256') {
  const h = (md as any)[algo].create();
  h.update(der);
  return h.digest().toHex().match(/.{2}/g)?.join(':').toUpperCase() ?? '';
}
function forgeOid(oid: string) {
  return (pki.oids as any)[oid] ?? oid;
}

const EC_CURVES: Record<string, { name: string; bits: number }> = {
  '1.2.840.10045.3.1.7': { name: 'P-256 (prime256v1)', bits: 256 },
  '1.3.132.0.34': { name: 'P-384 (secp384r1)', bits: 384 },
  '1.3.132.0.35': { name: 'P-521 (secp521r1)', bits: 521 },
  '1.3.132.0.10': { name: 'secp256k1', bits: 256 },
};
const ALG_NAMES: Record<string, string> = {
  '1.2.840.113549.1.1.1': 'RSA',
  '1.2.840.10045.2.1': 'EC',
  '1.3.101.112': 'Ed25519',
  '1.3.101.113': 'Ed448',
};

// Walk the certificate ASN.1 to recover the public-key algorithm/curve and the
// raw extension list (OID, critical flag, raw value) — node-forge's high-level
// API does not expose these for EC keys or as raw bytes.
function deepParse(der: string) {
  const result: { keyType: string; rawExts: { oid: string; name: string; critical: boolean; hex: string; b64: string }[] } = {
    keyType: 'unknown',
    rawExts: [],
  };
  try {
    const obj: any = asn1.fromDer(der);
    const tbs: any = obj.value[0];

    // --- Public key algorithm / curve ---
    for (const node of tbs.value) {
      if (node.constructed && node.type === asn1.Type.SEQUENCE && Array.isArray(node.value)) {
        const algSeq = node.value[0];
        if (algSeq?.constructed && Array.isArray(algSeq.value) && algSeq.value[0]?.type === asn1.Type.OID) {
          const algOid = asn1.derToOid(algSeq.value[0].value);
          const algName = ALG_NAMES[algOid];
          if (algName === 'RSA') {
            // handled by forge below (kept for clarity)
            result.keyType = 'RSA';
          }
          else if (algName === 'EC' && algSeq.value[1]?.type === asn1.Type.OID) {
            const curveOid = asn1.derToOid(algSeq.value[1].value);
            const c = EC_CURVES[curveOid];
            result.keyType = c ? `EC — ${c.name}, ${c.bits}-bit` : `EC — curve OID ${curveOid}`;
          }
          else if (algName === 'Ed25519' || algName === 'Ed448') {
            result.keyType = `${algName} (${algName === 'Ed25519' ? 256 : 448}-bit)`;
          }
          if (result.keyType !== 'unknown') {
            break;
          }
        }
      }
    }

    // --- Raw extensions: [3] EXPLICIT { SEQUENCE OF Extension } ---
    const extWrap = tbs.value.find((n: any) => n.tagClass === asn1.Class.CONTEXT_SPECIFIC && n.type === 3);
    if (extWrap && extWrap.value[0] && Array.isArray(extWrap.value[0].value)) {
      for (const ext of extWrap.value[0].value) {
        if (!Array.isArray(ext.value) || ext.value.length < 2) {
          continue;
        }
        const oid = asn1.derToOid(ext.value[0].value);
        let critical = false;
        let valNode = ext.value[1];
        if (ext.value.length === 3) {
          critical = ext.value[1].value !== '\x00' && ext.value[1].value !== false && ext.value[1].value !== 0;
          valNode = ext.value[2];
        }
        const raw: string = typeof valNode.value === 'string' ? valNode.value : asn1.toDer(valNode).getBytes();
        const hex = (util.bytesToHex(raw).toUpperCase().match(/.{2}/g) ?? []).join(' ');
        result.rawExts.push({ oid, name: forgeOid(oid), critical, hex, b64: util.encode64(raw) });
      }
    }
  }
  catch {
    // deep parse is best-effort; high-level fields still render
  }
  return result;
}

const info = computed(() => {
  error.value = '';
  const text = pem.value.trim();
  if (!text) {
    return null;
  }
  try {
    const cert = pki.certificateFromPem(text);
    const der = pki.pemToDer(text).getBytes();
    const san = cert.getExtension('subjectAltName') as any;
    const ku = cert.getExtension('keyUsage') as any;
    const eku = cert.getExtension('extKeyUsage') as any;
    const pub = cert.publicKey as any;
    const days = Math.floor((cert.validity.notAfter.getTime() - Date.now()) / 864e5);
    const deep = deepParse(der);
    const keyType = pub?.n
      ? `RSA ${pub.n.bitLength()}-bit`
      : (deep.keyType !== 'unknown' ? deep.keyType : 'EC / other');
    return {
      subject: attrs(cert.subject.attributes),
      issuer: attrs(cert.issuer.attributes),
      from: cert.validity.notBefore.toISOString(),
      to: cert.validity.notAfter.toISOString(),
      days,
      serial: cert.serialNumber,
      sigAlg: forgeOid(cert.siginfo.algorithmOid),
      keyType,
      sans: san?.altNames?.map((n: any) => n.value || n.ip).join(', ') || '—',
      keyUsage: ku ? Object.keys(ku).filter(k => ku[k] === true).join(', ') : '—',
      extKeyUsage: eku ? Object.keys(eku).filter(k => eku[k] === true).join(', ') : '—',
      extensions: cert.extensions.map((e: any) => e.name || e.id).join(', '),
      rawExts: deep.rawExts,
      md5: fp(der, 'md5'),
      sha1: fp(der, 'sha1'),
      sha256: fp(der, 'sha256'),
    };
  }
  catch (e: any) {
    error.value = `Could not parse certificate: ${e?.message ?? e}`;
    return null;
  }
});

const expiryColor = computed(() => {
  const d = info.value?.days;
  if (d == null) {
    return '#6f9f9b';
  }
  return d < 0 ? '#ff5c7c' : d < 10 ? '#ff5c7c' : d <= 30 ? '#f5a623' : '#1fbf75';
});
</script>

<template>
  <div class="tool">
    <c-alert type="warning" title="Privacy" mb-3>
      Parsed entirely client-side with node-forge — the certificate is not uploaded.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="pem" label="PEM certificate" multiline :rows="8" monospace placeholder="-----BEGIN CERTIFICATE-----" />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="info">
      <c-card mt-4 title="Validity">
        <div class="days" :style="{ color: expiryColor }">
          {{ info.days < 0 ? `Expired ${-info.days} days ago` : `${info.days} days remaining` }}
        </div>
        <table class="kv">
          <tbody>
            <tr><td>Not before</td><td class="mono">{{ info.from }}</td></tr>
            <tr><td>Not after</td><td class="mono">{{ info.to }}</td></tr>
          </tbody>
        </table>
      </c-card>
      <c-card mt-4 title="Details">
        <table class="kv">
          <tbody>
            <tr><td>Subject</td><td class="mono">{{ info.subject }}</td></tr>
            <tr><td>Issuer</td><td class="mono">{{ info.issuer }}</td></tr>
            <tr><td>Serial</td><td class="mono">{{ info.serial }}</td></tr>
            <tr><td>Signature algorithm</td><td class="mono">{{ info.sigAlg }}</td></tr>
            <tr><td>Public key</td><td class="mono">{{ info.keyType }}</td></tr>
            <tr><td>SANs</td><td class="mono">{{ info.sans }}</td></tr>
            <tr><td>Key usage</td><td class="mono">{{ info.keyUsage }}</td></tr>
            <tr><td>Ext. key usage</td><td class="mono">{{ info.extKeyUsage }}</td></tr>
            <tr><td>Extensions</td><td class="mono">{{ info.extensions }}</td></tr>
          </tbody>
        </table>
      </c-card>
      <c-card mt-4 title="Fingerprints">
        <table class="kv">
          <tbody>
            <tr><td>MD5</td><td class="mono">{{ info.md5 }}</td></tr>
            <tr><td>SHA-1</td><td class="mono">{{ info.sha1 }}</td></tr>
            <tr><td>SHA-256</td><td class="mono">{{ info.sha256 }}</td></tr>
          </tbody>
        </table>
      </c-card>
      <c-card mt-4>
        <button class="raw-toggle" type="button" @click="showRaw = !showRaw">
          <icon-mdi-chevron-right class="chev" :class="{ open: showRaw }" />
          Raw Extensions ({{ info.rawExts.length }})
        </button>
        <div v-show="showRaw" class="raw-body">
          <div v-if="!info.rawExts.length" class="muted">
            No extensions present.
          </div>
          <div v-for="(x, i) in info.rawExts" :key="i" class="rext">
            <div class="rhead">
              <span class="roid mono">{{ x.oid }}</span>
              <span class="rname">{{ x.name !== x.oid ? x.name : 'unknown' }}</span>
              <span class="rcrit" :class="x.critical ? 'crit' : 'noncrit'">{{ x.critical ? 'CRITICAL' : 'non-critical' }}</span>
            </div>
            <div class="rlabel">
              hex
            </div>
            <code class="rval">{{ x.hex }}</code>
            <div class="rlabel">
              base64
            </div>
            <code class="rval">{{ x.b64 }}</code>
          </div>
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.days { font-family: 'Courier New', monospace; font-size: 22px; font-weight: 700; margin-bottom: 12px; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #6f9f9b; width: 30%; }
.mono { font-family: 'Courier New', monospace; color: #00d4c8; word-break: break-all; }
.raw-toggle {
  display: flex; align-items: center; gap: 8px; width: 100%;
  background: transparent; border: none; cursor: pointer;
  color: #00d4c8; font-family: 'Courier New', monospace; font-size: 15px; font-weight: 700;
  text-align: left;
}
.chev { transition: transform 0.2s ease; }
.chev.open { transform: rotate(90deg); }
.raw-body { margin-top: 12px; }
.muted { color: #6f9f9b; }
.rext { padding: 10px 0; border-bottom: 1px solid #082b2b; }
.rhead { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.roid { color: #00d4c8; }
.rname { color: #e0f0f0; font-size: 13px; }
.rcrit { font-family: 'Courier New', monospace; font-size: 11px; padding: 1px 8px; border-radius: 999px; }
.rcrit.crit { color: #ff5c7c; border: 1px solid #ff5c7c; }
.rcrit.noncrit { color: #6f9f9b; border: 1px solid #0a3a3a; }
.rlabel { color: #6f9f9b; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-top: 8px; }
.rval { display: block; margin-top: 3px; background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 6px 9px; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; white-space: pre-wrap; }
</style>
