import { ListCheck } from '@vicons/tabler';
import { defineTool } from '../tool';

export const tool = defineTool({
  name: 'Ansible Inventory Validator',
  path: '/ansible-inventory-validator',
  description: 'Validate an Ansible inventory (INI or YAML), list groups/hosts and flag common mistakes.',
  keywords: ['ansible', 'inventory', 'validator', 'ini', 'yaml', 'hosts', 'groups'],
  component: () => import('./ansible-inventory-validator.vue'),
  icon: ListCheck,
  createdAt: new Date('2026-05-17'),
  category: 'Development',
});
