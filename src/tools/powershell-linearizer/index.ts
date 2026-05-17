import { Terminal2 } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'PowerShell Multiline to Single Line',
  path: '/powershell-linearizer',
  description: 'Collapse a multiline PowerShell script into a safe one-liner, optionally base64-encoded for RMM tools.',
  keywords: ['powershell', 'one-liner', 'linearize', 'rmm', 'encodedcommand', 'base64', 'ps1'],
  component: () => import('./powershell-linearizer.vue'),
  icon: Terminal2,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
