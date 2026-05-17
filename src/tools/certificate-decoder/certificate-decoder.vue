<script setup lang="ts">
import { computed, ref } from 'vue';
import { md, pki } from 'node-forge';

const pem = ref('');
const error = ref('');

function attrs(o: any[]) {
  return o.map(a => `${a.shortName || a.name}=${a.value}`).join(', ');
}
function fp(der: string, algo: 'md5' | 'sha1' | 'sha256') {
  const h = (md as any)[algo].create();
  h.update(der);
  return h.digest().toHex().match(/.{2}/g)?.join(':').toUpperCase() ?? '';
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
    return {
      subject: attrs(cert.subject.attributes),
      issuer: attrs(cert.issuer.attributes),
      from: cert.validity.notBefore.toISOString(),
      to: cert.validity.notAfter.toISOString(),
      days,
      serial: cert.serialNumber,
      sigAlg: forgeOid(cert.siginfo.algorithmOid),
      keyType: pub?.n ? `RSA ${pub.n.bitLength()}-bit` : 'EC / other',
      sans: san?.altNames?.map((n: any) => n.value || n.ip).join(', ') || '—',
      keyUsage: ku ? Object.keys(ku).filter(k => ku[k] === true).join(', ') : '—',
      extKeyUsage: eku ? Object.keys(eku).filter(k => eku[k] === true).join(', ') : '—',
      extensions: cert.extensions.map((e: any) => e.name || e.id).join(', '),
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

function forgeOid(oid: string) {
  return (pki.oids as any)[oid] ?? oid;
}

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
</style>
