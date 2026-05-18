import { Certificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Certificate Expiry Calculator',
  path: '/cert-expiry-calculator',
  description: 'Track TLS certificate expiry for pasted PEMs (parsed locally) or live domains, sorted soonest-first.',
  keywords: ['certificate', 'expiry', 'tls', 'ssl', 'date', 'pem', 'renewal'],
  component: () => import('./cert-expiry-calculator.vue'),
  icon: Certificate,
  createdAt: new Date('2026-05-18'),
  category: 'Date/Time',
});
