import { Mail } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Email Header Analyzer',
  path: '/email-header-analyzer',
  description: 'Parse raw email headers: routing path, SPF/DKIM/DMARC, anomalies and a phishing risk score. Client-side.',
  keywords: ['email', 'header', 'analyzer', 'spf', 'dkim', 'dmarc', 'phishing', 'forensic', 'received'],
  component: () => import('./email-header-analyzer.vue'),
  icon: Mail,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
