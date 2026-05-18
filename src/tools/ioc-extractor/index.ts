import { ListSearch } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'IOC Extractor',
  path: '/ioc-extractor',
  description: 'Extract & categorize IOCs (IPs, domains, URLs, emails, hashes, CVEs, registry keys, paths, MACs) from any text. Defang & export.',
  keywords: ['ioc', 'extractor', 'threat intel', 'forensic', 'defang', 'hash', 'cve', 'indicators'],
  component: () => import('./ioc-extractor.vue'),
  icon: ListSearch,
  createdAt: new Date('2026-05-17'),
  category: 'Forensic',
});
