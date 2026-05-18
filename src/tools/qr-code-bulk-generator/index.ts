import { Qrcode } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'QR Code Bulk Generator',
  path: '/qr-code-bulk-generator',
  description: 'Generate up to 50 QR codes from a list/CSV with custom size, EC level and colors. Download as a ZIP or PNG sheet.',
  keywords: ['qr', 'qrcode', 'bulk', 'batch', 'generator', 'barcode', 'zip'],
  component: () => import('./qr-code-bulk-generator.vue'),
  icon: Qrcode,
  createdAt: new Date('2026-05-18'),
  category: 'Barcodes',
});
