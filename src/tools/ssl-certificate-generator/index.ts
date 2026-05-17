import { Certificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSL Self-Signed Certificate Generator',
  path: '/ssl-certificate-generator',
  description: 'Generate a self-signed X.509 certificate and private key entirely in the browser.',
  keywords: ['ssl','tls','certificate','self-signed','x509','pem','key'],
  component: () => import('./ssl-certificate-generator.vue'),
  icon: Certificate,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
