import { AlertTriangle } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Malicious URL Analyzer',
  path: '/malicious-url-analyzer',
  description: 'Client-side URL risk analysis (no fetch): components, suspicious patterns, defang, plus an email link extractor.',
  keywords: ['url', 'malicious', 'phishing', 'analyzer', 'defang', 'forensic', 'homograph', 'typosquat'],
  component: () => import('./malicious-url-analyzer.vue'),
  icon: AlertTriangle,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
