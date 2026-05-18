import { Certificate } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Certificate Transparency Search',
  path: '/cert-transparency-search',
  description: 'Query crt.sh CT logs for all certificates of a domain and enumerate subdomains for attack-surface mapping.',
  keywords: ['certificate', 'transparency', 'crt.sh', 'osint', 'subdomain', 'enumeration', 'recon'],
  component: () => import('./cert-transparency-search.vue'),
  icon: Certificate,
  createdAt: new Date('2026-05-17'),
  category: 'OSINT',
});
