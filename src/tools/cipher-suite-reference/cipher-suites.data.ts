export interface Cipher {
  name: string
  proto: string
  kx: string
  au: string
  enc: string
  mac: string
  rating: 'secure' | 'weak' | 'broken'
}

export const CIPHERS: Cipher[] = [
  { name: 'TLS_AES_128_GCM_SHA256', proto: 'TLS 1.3', kx: 'ECDHE', au: 'any', enc: 'AES-128-GCM', mac: 'SHA256', rating: 'secure' },
  { name: 'TLS_AES_256_GCM_SHA384', proto: 'TLS 1.3', kx: 'ECDHE', au: 'any', enc: 'AES-256-GCM', mac: 'SHA384', rating: 'secure' },
  { name: 'TLS_CHACHA20_POLY1305_SHA256', proto: 'TLS 1.3', kx: 'ECDHE', au: 'any', enc: 'ChaCha20-Poly1305', mac: 'SHA256', rating: 'secure' },
  { name: 'ECDHE-ECDSA-AES128-GCM-SHA256', proto: 'TLS 1.2', kx: 'ECDHE', au: 'ECDSA', enc: 'AES-128-GCM', mac: 'SHA256', rating: 'secure' },
  { name: 'ECDHE-RSA-AES128-GCM-SHA256', proto: 'TLS 1.2', kx: 'ECDHE', au: 'RSA', enc: 'AES-128-GCM', mac: 'SHA256', rating: 'secure' },
  { name: 'ECDHE-ECDSA-AES256-GCM-SHA384', proto: 'TLS 1.2', kx: 'ECDHE', au: 'ECDSA', enc: 'AES-256-GCM', mac: 'SHA384', rating: 'secure' },
  { name: 'ECDHE-RSA-AES256-GCM-SHA384', proto: 'TLS 1.2', kx: 'ECDHE', au: 'RSA', enc: 'AES-256-GCM', mac: 'SHA384', rating: 'secure' },
  { name: 'ECDHE-ECDSA-CHACHA20-POLY1305', proto: 'TLS 1.2', kx: 'ECDHE', au: 'ECDSA', enc: 'ChaCha20-Poly1305', mac: 'SHA256', rating: 'secure' },
  { name: 'ECDHE-RSA-CHACHA20-POLY1305', proto: 'TLS 1.2', kx: 'ECDHE', au: 'RSA', enc: 'ChaCha20-Poly1305', mac: 'SHA256', rating: 'secure' },
  { name: 'DHE-RSA-AES128-GCM-SHA256', proto: 'TLS 1.2', kx: 'DHE', au: 'RSA', enc: 'AES-128-GCM', mac: 'SHA256', rating: 'secure' },
  { name: 'DHE-RSA-AES256-GCM-SHA384', proto: 'TLS 1.2', kx: 'DHE', au: 'RSA', enc: 'AES-256-GCM', mac: 'SHA384', rating: 'secure' },
  { name: 'ECDHE-RSA-AES128-SHA256', proto: 'TLS 1.2', kx: 'ECDHE', au: 'RSA', enc: 'AES-128-CBC', mac: 'SHA256', rating: 'weak' },
  { name: 'ECDHE-RSA-AES256-SHA384', proto: 'TLS 1.2', kx: 'ECDHE', au: 'RSA', enc: 'AES-256-CBC', mac: 'SHA384', rating: 'weak' },
  { name: 'AES128-GCM-SHA256', proto: 'TLS 1.2', kx: 'RSA', au: 'RSA', enc: 'AES-128-GCM', mac: 'SHA256', rating: 'weak' },
  { name: 'AES256-SHA256', proto: 'TLS 1.2', kx: 'RSA', au: 'RSA', enc: 'AES-256-CBC', mac: 'SHA256', rating: 'weak' },
  { name: 'ECDHE-RSA-AES128-SHA', proto: 'TLS 1.0', kx: 'ECDHE', au: 'RSA', enc: 'AES-128-CBC', mac: 'SHA1', rating: 'weak' },
  { name: 'AES128-SHA', proto: 'TLS 1.0', kx: 'RSA', au: 'RSA', enc: 'AES-128-CBC', mac: 'SHA1', rating: 'weak' },
  { name: 'AES256-SHA', proto: 'TLS 1.0', kx: 'RSA', au: 'RSA', enc: 'AES-256-CBC', mac: 'SHA1', rating: 'weak' },
  { name: 'DES-CBC3-SHA (3DES)', proto: 'TLS 1.0', kx: 'RSA', au: 'RSA', enc: '3DES-CBC', mac: 'SHA1', rating: 'broken' },
  { name: 'EDH-RSA-DES-CBC3-SHA', proto: 'TLS 1.0', kx: 'DHE', au: 'RSA', enc: '3DES-CBC', mac: 'SHA1', rating: 'broken' },
  { name: 'RC4-SHA', proto: 'TLS 1.0', kx: 'RSA', au: 'RSA', enc: 'RC4-128', mac: 'SHA1', rating: 'broken' },
  { name: 'RC4-MD5', proto: 'SSL 3.0', kx: 'RSA', au: 'RSA', enc: 'RC4-128', mac: 'MD5', rating: 'broken' },
  { name: 'DES-CBC-SHA', proto: 'SSL 3.0', kx: 'RSA', au: 'RSA', enc: 'DES-CBC', mac: 'SHA1', rating: 'broken' },
  { name: 'EXP-RC4-MD5', proto: 'SSL 3.0', kx: 'RSA(512)', au: 'RSA', enc: 'RC4-40 (export)', mac: 'MD5', rating: 'broken' },
  { name: 'NULL-SHA', proto: 'TLS 1.0', kx: 'RSA', au: 'RSA', enc: 'None', mac: 'SHA1', rating: 'broken' },
  { name: 'ADH-AES128-SHA', proto: 'TLS 1.0', kx: 'DH(anon)', au: 'None', enc: 'AES-128-CBC', mac: 'SHA1', rating: 'broken' },
];
