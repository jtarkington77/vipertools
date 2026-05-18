import { At } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Email Quick Check',
  path: '/email-quick-check',
  description: 'Validate an email, detect disposable/free providers, check MX/SPF and HIBP breaches.',
  keywords: ['email', 'quick', 'check', 'osint', 'disposable', 'mx', 'spf', 'hibp', 'breach'],
  component: () => import('./email-quick-check.vue'),
  icon: At,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
