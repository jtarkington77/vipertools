import { ClipboardCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'WiFi Security Assessment Checklist',
  path: '/wifi-security-checklist',
  description: 'Interactive WiFi hardening checklist with progress tracking and report export.',
  keywords: ['wifi','security','checklist','hardening','wpa','audit'],
  component: () => import('./wifi-security-checklist.vue'),
  icon: ClipboardCheck,
  createdAt: new Date('2026-05-17'),
  category: 'Network',
});
