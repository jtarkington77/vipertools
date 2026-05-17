import { FileCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Hash File',
  path: '/hash-file',
  description: 'Hash any file (MD5, SHA1, SHA-256/512, SHA3-256, RIPEMD160) client-side, identify and compare hashes.',
  keywords: ['hash','file','md5','sha256','sha512','checksum','integrity','ripemd160'],
  component: () => import('./hash-file.vue'),
  icon: FileCheck,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
