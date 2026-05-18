import { Ghost } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'White / Hidden Text Detector',
  path: '/hidden-text-detector',
  description: 'Detect zero-width / invisible Unicode, RTL overrides, homographs and hidden HTML text. Client-side.',
  keywords: ['hidden', 'text', 'zero-width', 'unicode', 'rtlo', 'homograph', 'forensic', 'steganography'],
  component: () => import('./hidden-text-detector.vue'),
  icon: Ghost,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
