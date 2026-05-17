import { FileCertificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'CSR Generator',
  path: '/csr-generator',
  description: 'Generate a Certificate Signing Request (CSR) and private key client-side.',
  keywords: ['csr','certificate','signing','request','x509','pem','key'],
  component: () => import('./csr-generator.vue'),
  icon: FileCertificate,
  createdAt: new Date('2026-05-17'),
  category: 'Crypto/Security',
});
