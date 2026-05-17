import { Certificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'SSL Expiry Checker',
  path: '/ssl-expiry-checker',
  description: 'Check a domain TLS certificate expiry and issuer.',
  keywords: ['ssl','tls','certificate','expiry','https','x509'],
  component: () => import('./ssl-expiry-checker.vue'),
  icon: Certificate,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
