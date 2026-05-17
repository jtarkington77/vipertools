import { md, pki } from 'node-forge';
import workerScript from 'node-forge/dist/prime.worker.min?url';

export interface CertConfig {
  commonName: string
  organization: string
  country: string
  state: string
  city: string
  days: number
  bits: number
  sans: string[]
}

function genKeyPair(bits: number) {
  return new Promise<pki.rsa.KeyPair>((resolve, reject) =>
    pki.rsa.generateKeyPair({ bits, workerScript }, (err, kp) => (err ? reject(err) : resolve(kp))),
  );
}

export async function generateSelfSigned(cfg: CertConfig) {
  const keys = await genKeyPair(cfg.bits);
  const cert = pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = `00${Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('')}`;
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date(Date.now() + cfg.days * 864e5);

  const attrs = [
    { name: 'commonName', value: cfg.commonName },
    { name: 'organizationName', value: cfg.organization },
    { name: 'countryName', value: cfg.country },
    { shortName: 'ST', value: cfg.state },
    { name: 'localityName', value: cfg.city },
  ].filter(a => a.value);

  cert.setSubject(attrs);
  cert.setIssuer(attrs);

  const extensions: any[] = [
    { name: 'basicConstraints', cA: true },
    { name: 'keyUsage', digitalSignature: true, keyEncipherment: true, dataEncipherment: true },
    { name: 'extKeyUsage', serverAuth: true, clientAuth: true },
  ];
  if (cfg.sans.length) {
    extensions.push({
      name: 'subjectAltName',
      altNames: cfg.sans.map(s => (/^\d+\.\d+\.\d+\.\d+$/.test(s) ? { type: 7, ip: s } : { type: 2, value: s })),
    });
  }
  cert.setExtensions(extensions);
  cert.sign(keys.privateKey, md.sha256.create());

  const certPem = pki.certificateToPem(cert);
  const keyPem = pki.privateKeyToPem(keys.privateKey);
  const der = pki.pemToDer(certPem).getBytes();
  const fp = md.sha256.create();
  fp.update(der);
  const fingerprint = fp.digest().toHex().match(/.{2}/g)?.join(':').toUpperCase() ?? '';

  return {
    certPem,
    keyPem,
    fingerprint,
    expiry: cert.validity.notAfter.toISOString(),
    sans: cfg.sans,
  };
}
