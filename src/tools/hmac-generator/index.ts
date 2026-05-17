import { Fingerprint } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'HMAC Generator',
  path: '/hmac-generator',
  description: 'Compute an HMAC of text or a file with SHA-1/256/384/512 via Web Crypto.',
  keywords: ['hmac','mac','signature','sha256','integrity','authentication'],
  component: () => import('./hmac-generator.vue'),
  icon: Fingerprint,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
