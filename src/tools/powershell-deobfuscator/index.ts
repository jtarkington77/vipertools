import { Terminal2 } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'PowerShell Deobfuscator',
  path: '/powershell-deobfuscator',
  description: 'Peel common PowerShell obfuscation (char arrays, -EncodedCommand, backticks, replace/format, IEX) and flag dangerous cmdlets.',
  keywords: ['powershell', 'deobfuscator', 'malware', 'forensic', 'iex', 'encodedcommand', 'amsi'],
  component: () => import('./powershell-deobfuscator.vue'),
  icon: Terminal2,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
