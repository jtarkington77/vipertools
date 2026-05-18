import { Binary } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'String Extractor',
  path: '/string-extractor',
  description: 'Extract printable ASCII/Unicode strings from a file or pasted binary/hex (like the strings command), client-side.',
  keywords: ['strings', 'extractor', 'binary', 'forensic', 'ascii', 'hex', 'malware'],
  component: () => import('./string-extractor.vue'),
  icon: Binary,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
