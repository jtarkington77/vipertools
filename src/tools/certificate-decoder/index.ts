import { FileDigit } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Certificate Decoder',
  path: '/certificate-decoder',
  description: 'Decode and inspect a PEM X.509 certificate entirely client-side.',
  keywords: ['certificate','x509','decode','pem','ssl','tls','parser'],
  component: () => import('./certificate-decoder.vue'),
  icon: FileDigit,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
