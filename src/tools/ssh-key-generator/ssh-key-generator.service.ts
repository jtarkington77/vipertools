// Client-side SSH key generation using the Web Crypto API.
// Produces correctly-encoded OpenSSH public keys and unencrypted
// openssh-key-v1 private keys. No data leaves the browser.

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]);
  }
  return btoa(s);
}

class Buf {
  private parts: Uint8Array[] = [];
  u32(n: number) {
    this.parts.push(new Uint8Array([(n >>> 24) & 0xFF, (n >>> 16) & 0xFF, (n >>> 8) & 0xFF, n & 0xFF]));
    return this;
  }

  raw(b: Uint8Array) {
    this.parts.push(b);
    return this;
  }

  str(b: Uint8Array | string) {
    const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : b;
    this.u32(bytes.length).raw(bytes);
    return this;
  }

  mpint(b: Uint8Array) {
    let i = 0;
    while (i < b.length - 1 && b[i] === 0) {
      i++;
    }
    let v = b.subarray(i);
    if (v.length > 0 && (v[0] & 0x80)) {
      const p = new Uint8Array(v.length + 1);
      p.set(v, 1);
      v = p;
    }
    this.str(v);
    return this;
  }

  bytes(): Uint8Array {
    const len = this.parts.reduce((a, p) => a + p.length, 0);
    const out = new Uint8Array(len);
    let o = 0;
    for (const p of this.parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }
}

function wrapPem(label: string, bytes: Uint8Array): string {
  const b64 = bytesToB64(bytes);
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}

function wrapOpenSshPrivate(bytes: Uint8Array): string {
  const b64 = bytesToB64(bytes);
  const lines = b64.match(/.{1,70}/g) ?? [];
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${lines.join('\n')}\n-----END OPENSSH PRIVATE KEY-----\n`;
}

const CURVE: Record<string, { name: string; sshName: string; bytes: number }> = {
  'P-256': { name: 'P-256', sshName: 'nistp256', bytes: 32 },
  'P-384': { name: 'P-384', sshName: 'nistp384', bytes: 48 },
  'P-521': { name: 'P-521', sshName: 'nistp521', bytes: 66 },
};

export interface SshKeyResult {
  publicKeyOpenSsh: string
  privateKeyOpenSsh: string
  privateKeyPem: string
  fingerprintSha256: string
  algorithmLabel: string
  bits: number
  privateFileName: string
}

function fixedLen(b: Uint8Array, n: number): Uint8Array {
  if (b.length === n) {
    return b;
  }
  const out = new Uint8Array(n);
  out.set(b, n - b.length);
  return out;
}

async function fingerprint(publicBlob: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', publicBlob));
  return `SHA256:${bytesToB64(digest).replace(/=+$/, '')}`;
}

function assemblePrivate(publicBlob: Uint8Array, privateKeyPart: Uint8Array, comment: string): Uint8Array {
  const check = crypto.getRandomValues(new Uint8Array(4));
  const inner = new Buf().raw(check).raw(check).raw(privateKeyPart).str(comment);
  let innerBytes = inner.bytes();
  const pad = (8 - (innerBytes.length % 8)) % 8;
  if (pad > 0) {
    const p = new Uint8Array(innerBytes.length + pad);
    p.set(innerBytes);
    for (let i = 0; i < pad; i++) {
      p[innerBytes.length + i] = i + 1;
    }
    innerBytes = p;
  }
  const magic = new TextEncoder().encode('openssh-key-v1\0');
  return new Buf()
    .raw(magic)
    .str('none')
    .str('none')
    .str(new Uint8Array(0))
    .u32(1)
    .str(publicBlob)
    .str(innerBytes)
    .bytes();
}

export async function generateSshKey(opts: {
  algorithm: 'rsa' | 'ecdsa' | 'ed25519'
  rsaBits?: number
  ecCurve?: 'P-256' | 'P-384' | 'P-521'
  comment?: string
}): Promise<SshKeyResult> {
  const comment = opts.comment?.trim() || 'vipertools@local';

  if (opts.algorithm === 'rsa') {
    const bits = opts.rsaBits ?? 4096;
    const kp = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    ) as CryptoKeyPair;
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const n = b64urlToBytes(jwk.n!);
    const e = b64urlToBytes(jwk.e!);
    const d = b64urlToBytes(jwk.d!);
    const p = b64urlToBytes(jwk.p!);
    const q = b64urlToBytes(jwk.q!);
    const iqmp = b64urlToBytes(jwk.qi!);
    const pub = new Buf().str('ssh-rsa').mpint(e).mpint(n).bytes();
    const priv = new Buf().str('ssh-rsa').mpint(n).mpint(e).mpint(d).mpint(iqmp).mpint(p).mpint(q).bytes();
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
    return {
      publicKeyOpenSsh: `ssh-rsa ${bytesToB64(pub)} ${comment}\n`,
      privateKeyOpenSsh: wrapOpenSshPrivate(assemblePrivate(pub, priv, comment)),
      privateKeyPem: wrapPem('PRIVATE KEY', pkcs8),
      fingerprintSha256: await fingerprint(pub),
      algorithmLabel: 'RSA',
      bits,
      privateFileName: 'id_rsa',
    };
  }

  if (opts.algorithm === 'ecdsa') {
    const c = CURVE[opts.ecCurve ?? 'P-256'];
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: c.name }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const x = fixedLen(b64urlToBytes(jwk.x!), c.bytes);
    const y = fixedLen(b64urlToBytes(jwk.y!), c.bytes);
    const dRaw = b64urlToBytes(jwk.d!);
    const Q = new Uint8Array(1 + x.length + y.length);
    Q[0] = 0x04;
    Q.set(x, 1);
    Q.set(y, 1 + x.length);
    const type = `ecdsa-sha2-${c.sshName}`;
    const pub = new Buf().str(type).str(c.sshName).str(Q).bytes();
    const priv = new Buf().str(type).str(c.sshName).str(Q).mpint(dRaw).bytes();
    const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
    return {
      publicKeyOpenSsh: `${type} ${bytesToB64(pub)} ${comment}\n`,
      privateKeyOpenSsh: wrapOpenSshPrivate(assemblePrivate(pub, priv, comment)),
      privateKeyPem: wrapPem('PRIVATE KEY', pkcs8),
      fingerprintSha256: await fingerprint(pub),
      algorithmLabel: `ECDSA (${c.sshName})`,
      bits: c.bytes * 8,
      privateFileName: 'id_ecdsa',
    };
  }

  // Ed25519 — requires browser Web Crypto Ed25519 support.
  const kp = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const pubBytes = fixedLen(b64urlToBytes(jwk.x!), 32);
  const seed = fixedLen(b64urlToBytes(jwk.d!), 32);
  const priv64 = new Uint8Array(64);
  priv64.set(seed, 0);
  priv64.set(pubBytes, 32);
  const pub = new Buf().str('ssh-ed25519').str(pubBytes).bytes();
  const priv = new Buf().str('ssh-ed25519').str(pubBytes).str(priv64).bytes();
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
  return {
    publicKeyOpenSsh: `ssh-ed25519 ${bytesToB64(pub)} ${comment}\n`,
    privateKeyOpenSsh: wrapOpenSshPrivate(assemblePrivate(pub, priv, comment)),
    privateKeyPem: wrapPem('PRIVATE KEY', pkcs8),
    fingerprintSha256: await fingerprint(pub),
    algorithmLabel: 'Ed25519',
    bits: 256,
    privateFileName: 'id_ed25519',
  };
}
