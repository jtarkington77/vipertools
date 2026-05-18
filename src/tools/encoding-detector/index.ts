import { Scan } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Encoding Detector',
  path: '/encoding-detector',
  description: 'Detect the likely encoding of a suspicious string (Base64, hex, URL, HTML, ROT13, binary, morse…) with one-click decode.',
  keywords: ['encoding', 'detector', 'base64', 'hex', 'rot13', 'morse', 'forensic', 'decode'],
  component: () => import('./encoding-detector.vue'),
  icon: Scan,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
