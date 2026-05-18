import { Code } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Base64 Chain Decoder',
  path: '/base64-chain-decoder',
  description: 'Auto-peel multi-layer encodings (Base64, URL, HTML, hex, ROT13, reverse) and flag suspicious content.',
  keywords: ['base64', 'chain', 'decoder', 'multi-layer', 'rot13', 'url', 'forensic', 'malware'],
  component: () => import('./base64-chain-decoder.vue'),
  icon: Code,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
