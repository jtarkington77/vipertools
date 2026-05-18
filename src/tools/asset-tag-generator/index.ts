import { Tag } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Asset Tag Generator',
  path: '/asset-tag-generator',
  description: 'Generate sequential IT asset tags as QR codes, Code 128 barcodes or a text/CSV list, with a printable PNG sheet.',
  keywords: ['asset', 'tag', 'generator', 'qr', 'barcode', 'inventory', 'it', 'label'],
  component: () => import('./asset-tag-generator.vue'),
  icon: Tag,
  createdAt: new Date('2026-05-18'),
  category: 'Barcodes',
});
