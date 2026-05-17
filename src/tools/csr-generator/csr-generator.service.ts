import { md, pki } from 'node-forge';
import workerScript from 'node-forge/dist/prime.worker.min?url';

export interface CsrConfig {
  commonName: string
  organization: string
  organizationalUnit: string
  country: string
  state: string
  city: string
  email: string
  bits: number
  sans: string[]
}

function genKeyPair(bits: number) {
  return new Promise<pki.rsa.KeyPair>((resolve, reject) =>
    pki.rsa.generateKeyPair({ bits, workerScript }, (err, kp) => (err ? reject(err) : resolve(kp))),
  );
}

export async function generateCsr(cfg: CsrConfig) {
  const keys = await genKeyPair(cfg.bits);
  const csr = pki.createCertificationRequest();
  csr.publicKey = keys.publicKey;
  csr.setSubject([
    { name: 'commonName', value: cfg.commonName },
    { name: 'organizationName', value: cfg.organization },
    { shortName: 'OU', value: cfg.organizationalUnit },
    { name: 'countryName', value: cfg.country },
    { shortName: 'ST', value: cfg.state },
    { name: 'localityName', value: cfg.city },
    { name: 'emailAddress', value: cfg.email },
  ].filter(a => a.value));

  if (cfg.sans.length) {
    csr.setAttributes([{
      name: 'extensionRequest',
      extensions: [{
        name: 'subjectAltName',
        altNames: cfg.sans.map(s => (/^\d+\.\d+\.\d+\.\d+$/.test(s) ? { type: 7, ip: s } : { type: 2, value: s })),
      }],
    }]);
  }

  csr.sign(keys.privateKey, md.sha256.create());

  return {
    csrPem: pki.certificationRequestToPem(csr),
    keyPem: pki.privateKeyToPem(keys.privateKey),
  };
}
