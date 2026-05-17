<script setup lang="ts">
import { computed, ref } from 'vue';
import { CATEGORIES, WIN_EVENTS } from './windows-event-ids.data';
import CheatsheetMemo from '../_cheatsheet/CheatsheetMemo.vue';
import type { CheatMeta, CheatSection } from '../_cheatsheet/CheatsheetMemo.vue';

const CAT_COLORS: Record<string, string> = {
  'Authentication': '#00d4c8',
  'Account Management': '#5ad1ff',
  'Process Execution': '#ffb020',
  'Lateral Movement': '#ff8a3d',
  'Persistence': '#ff5c7c',
  'Privilege Escalation': '#ff4d9d',
  'Object Access': '#9b8cff',
  'Policy Change': '#7ed957',
  'System': '#8aa6a3',
};

const categoryFilter = ref('All');
const categoryOpts = [
  { label: `All categories (${WIN_EVENTS.length})`, value: 'All' },
  ...CATEGORIES.map(c => ({
    label: `${c} (${WIN_EVENTS.filter(e => e.category === c).length})`,
    value: c,
  })),
];

const sections = computed<CheatSection[]>(() =>
  CATEGORIES
    .filter(cat => categoryFilter.value === 'All' || categoryFilter.value === cat)
    .map((cat) => {
      const events = WIN_EVENTS.filter(e => e.category === cat);
      return {
        id: cat,
        title: cat,
        entries: events.map((e) => {
          const meta: CheatMeta[] = [
            { label: 'significance', value: e.significance },
            {
              label: 'powershell',
              value: `Get-WinEvent -FilterHashtable @{LogName='${e.log}';Id=${e.id}} -MaxEvents 50`,
              mono: true,
              copyable: true,
            },
          ];
          meta.push({ label: 'log', value: `${e.log} log`, mono: true });
          if (e.wazuh) {
            meta.push({ label: 'wazuh rule', value: e.wazuh, mono: true });
          }
          return {
            command: String(e.id),
            description: `${e.title} — ${e.description}`,
            tag: e.category,
            tagColor: CAT_COLORS[e.category] ?? '#00d4c8',
            meta,
          };
        }),
      };
    })
    .filter(s => s.entries.length > 0),
);
</script>

<template>
  <CheatsheetMemo
    :sections="sections"
    placeholder="Search an Event ID (e.g. 4625) or keywords (e.g. failed login, kerberoasting)…"
  >
    <template #filters>
      <c-select
        v-model:value="categoryFilter"
        :options="categoryOpts"
        label="Category"
        label-position="left"
        style="min-width: 280px;"
      />
      <span class="hint">Type an ID number or describe what you're investigating — search matches IDs, titles, descriptions and significance.</span>
    </template>
  </CheatsheetMemo>
</template>

<style scoped lang="less">
.hint { color: #6f9f9b; font-size: 12px; font-family: 'Courier New', monospace; }
</style>
