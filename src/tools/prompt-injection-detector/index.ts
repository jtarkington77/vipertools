import { ShieldCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Prompt Injection Detector',
  path: '/prompt-injection-detector',
  description: 'Scan untrusted text for prompt-injection / jailbreak / exfiltration patterns and encoding tricks. Client-side.',
  keywords: ['prompt', 'injection', 'detector', 'ai', 'jailbreak', 'security', 'llm', 'sanitization'],
  component: () => import('./prompt-injection-detector.vue'),
  icon: ShieldCheck,
  createdAt: new Date('2026-05-18'),
  category: 'AI',
});
