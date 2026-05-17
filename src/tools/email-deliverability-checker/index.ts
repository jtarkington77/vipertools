import { MailForward } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Email Deliverability Checker',
  path: '/email-deliverability-checker',
  description: 'Check SPF, DKIM and DMARC for a domain in one pass with recommendations.',
  keywords: ['email','spf','dkim','dmarc','deliverability','dns'],
  component: () => import('./email-deliverability-checker.vue'),
  icon: MailForward,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
