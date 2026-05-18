import { Clock } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Log Timestamp Normalizer',
  path: '/log-timestamp-normalizer',
  description: 'Detect mixed timestamp formats in a log and rewrite them all to one format & timezone. Client-side.',
  keywords: ['log', 'timestamp', 'normalize', 'date', 'epoch', 'iso8601', 'syslog', 'timezone'],
  component: () => import('./log-timestamp-normalizer.vue'),
  icon: Clock,
  createdAt: new Date('2026-05-18'),
  category: 'Date/Time',
});
