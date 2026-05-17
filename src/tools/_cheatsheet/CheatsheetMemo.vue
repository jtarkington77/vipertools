<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useCopy } from '@/composable/copy';

export interface CheatMeta {
  label: string
  value: string
  mono?: boolean
  copyable?: boolean
}
export interface CheatEntry {
  command: string
  description?: string
  example?: string
  tag?: string
  tagColor?: string
  meta?: CheatMeta[]
}
export interface CheatSection {
  id: string
  title: string
  entries: CheatEntry[]
}

const props = defineProps<{
  sections: CheatSection[]
  placeholder?: string
}>();

const { copy } = useCopy();

const search = ref('');
const collapsed = reactive<Record<string, boolean>>(
  Object.fromEntries(props.sections.map(s => [s.id, true])),
);

const query = computed(() => search.value.trim().toLowerCase());

function matches(entry: CheatEntry, sectionTitle: string) {
  const q = query.value;
  if (!q) {
    return true;
  }
  return (
    entry.command.toLowerCase().includes(q)
    || (entry.description?.toLowerCase().includes(q) ?? false)
    || (entry.example?.toLowerCase().includes(q) ?? false)
    || (entry.tag?.toLowerCase().includes(q) ?? false)
    || (entry.meta?.some(m => m.value.toLowerCase().includes(q) || m.label.toLowerCase().includes(q)) ?? false)
    || sectionTitle.toLowerCase().includes(q)
  );
}

const filteredSections = computed(() =>
  props.sections
    .map(section => ({
      ...section,
      entries: section.entries.filter(e => matches(e, section.title)),
    }))
    .filter(section => section.entries.length > 0),
);

const totalMatches = computed(() =>
  filteredSections.value.reduce((n, s) => n + s.entries.length, 0),
);

function isOpen(sectionId: string) {
  if (query.value) {
    return true;
  }
  return !collapsed[sectionId];
}

function toggle(sectionId: string) {
  if (query.value) {
    return;
  }
  collapsed[sectionId] = !collapsed[sectionId];
}

function copyText(text: string) {
  copy(text, { notificationMessage: 'Copied to clipboard' });
}
</script>

<template>
  <div class="cc-memo">
    <div class="search-bar">
      <icon-mdi-magnify class="search-icon" />
      <input
        v-model="search"
        type="text"
        class="search-input"
        :placeholder="props.placeholder ?? 'Search…'"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
      >
      <span class="search-count">{{ totalMatches }} result{{ totalMatches === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="$slots.filters" class="filters">
      <slot name="filters" />
    </div>

    <div v-if="filteredSections.length === 0" class="no-results">
      No matches for "<span class="hl">{{ search }}</span>".
    </div>

    <section v-for="section in filteredSections" :key="section.id" class="cc-section">
      <button class="section-header" type="button" @click="toggle(section.id)">
        <icon-mdi-chevron-right class="chevron" :class="{ open: isOpen(section.id) }" />
        <span class="section-title">{{ section.title }}</span>
        <span class="section-badge">{{ section.entries.length }}</span>
      </button>

      <div v-show="isOpen(section.id)" class="section-body">
        <div v-for="(entry, i) in section.entries" :key="i" class="entry">
          <div class="entry-top">
            <code class="entry-command">{{ entry.command }}</code>
            <span
              v-if="entry.tag"
              class="entry-tag"
              :style="entry.tagColor ? { color: entry.tagColor, borderColor: entry.tagColor } : undefined"
            >{{ entry.tag }}</span>
            <button class="copy-btn" type="button" title="Copy to clipboard" @click="copyText(entry.command)">
              <icon-mdi-content-copy />
            </button>
          </div>
          <div v-if="entry.description" class="entry-desc">
            {{ entry.description }}
          </div>
          <div v-if="entry.example" class="entry-example">
            <span class="example-label">example</span>
            <code>{{ entry.example }}</code>
            <button class="copy-mini" type="button" title="Copy example" @click="copyText(entry.example)">
              <icon-mdi-content-copy />
            </button>
          </div>
          <div v-for="(m, mi) in entry.meta" :key="mi" class="entry-meta">
            <span class="meta-label">{{ m.label }}</span>
            <code v-if="m.mono">{{ m.value }}</code>
            <span v-else class="meta-value">{{ m.value }}</span>
            <button v-if="m.copyable" class="copy-mini" type="button" title="Copy" @click="copyText(m.value)">
              <icon-mdi-content-copy />
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped lang="less">
@bg: #041a1a;
@panel: #031212;
@accent: #00d4c8;
@accent-soft: rgba(0, 212, 200, 0.12);
@border: #0a3a3a;
@text: #e0f0f0;
@muted: #6f9f9b;
@mono: 'Courier New', 'Courier', ui-monospace, monospace;

.cc-memo { max-width: 980px; margin: 0 auto; width: 100%; color: @text; background: @bg; }

.search-bar {
  position: sticky; top: 0; z-index: 5;
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px; margin-bottom: 16px;
  background: @panel; border: 1px solid @border; border-radius: 6px;
  box-shadow: 0 0 10px rgba(0, 212, 200, 0.08);

  .search-icon { color: @accent; font-size: 20px; flex-shrink: 0; }
  .search-input {
    flex: 1; background: transparent; border: none; outline: none;
    color: @text; font-size: 15px; font-family: @mono;
    &::placeholder { color: @muted; }
  }
  .search-count { color: @muted; font-size: 12px; font-family: @mono; white-space: nowrap; }
  &:focus-within { border-color: @accent; box-shadow: 0 0 8px rgba(0, 212, 200, 0.45); }
}

.filters {
  display: flex; flex-wrap: wrap; gap: 12px; align-items: center;
  padding: 12px 14px; margin-bottom: 16px;
  background: @panel; border: 1px solid @border; border-radius: 6px;
}

.no-results {
  color: @muted; text-align: center; padding: 40px 0; font-family: @mono;
  .hl { color: @accent; }
}

.cc-section {
  margin-bottom: 14px; border: 1px solid @border; border-radius: 6px;
  overflow: hidden; background: @panel;
}

.section-header {
  display: flex; align-items: center; gap: 10px; width: 100%;
  padding: 12px 16px; background: transparent; border: none; cursor: pointer;
  color: @accent; font-family: @mono; font-size: 16px; font-weight: 700;
  letter-spacing: 1px; text-transform: uppercase; text-align: left;
  transition: background 0.15s ease, text-shadow 0.15s ease;
  &:hover { background: @accent-soft; text-shadow: 0 0 8px @accent; }
  .chevron { flex-shrink: 0; transition: transform 0.2s ease; transform: rotate(0deg); &.open { transform: rotate(90deg); } }
  .section-title { flex: 1; }
  .section-badge { font-size: 12px; font-weight: 500; color: @bg; background: @accent; border-radius: 999px; padding: 1px 9px; }
}

.section-body { border-top: 1px solid @border; padding: 8px 12px 12px; }

.entry {
  padding: 12px 8px;
  & + .entry { border-top: 1px solid fade(@border, 60%); }
}

.entry-top { display: flex; align-items: flex-start; gap: 10px; }

.entry-command {
  flex: 1; font-family: @mono; font-size: 14px; color: @accent;
  background: #020d0d; border: 1px solid @border; border-radius: 4px;
  padding: 7px 10px; word-break: break-word; white-space: pre-wrap;
}

.entry-tag {
  flex-shrink: 0; align-self: center; font-family: @mono; font-size: 11px;
  text-transform: uppercase; letter-spacing: 1px; color: @accent;
  border: 1px solid @border; border-radius: 999px; padding: 2px 10px;
}

.copy-btn {
  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
  width: 34px; height: 34px; background: transparent; border: 1px solid @border;
  border-radius: 4px; color: @accent; cursor: pointer; font-size: 16px;
  transition: all 0.15s ease;
  &:hover { background: @accent; color: @bg; box-shadow: 0 0 8px rgba(0, 212, 200, 0.55); }
}

.entry-desc { margin-top: 8px; color: @text; opacity: 0.85; font-size: 14px; line-height: 1.45; }

.entry-example, .entry-meta {
  margin-top: 8px; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap;
  .example-label, .meta-label {
    font-family: @mono; font-size: 11px; text-transform: uppercase;
    letter-spacing: 1px; color: @muted;
  }
  code {
    font-family: @mono; font-size: 13px; color: @muted; background: #020d0d;
    border: 1px dashed @border; border-radius: 4px; padding: 4px 8px;
    word-break: break-word; white-space: pre-wrap;
  }
  .meta-value { font-size: 13px; color: @text; opacity: 0.8; }
}

.copy-mini {
  background: transparent; border: none; color: @muted; cursor: pointer;
  font-size: 13px; padding: 2px; transition: color 0.15s ease;
  &:hover { color: @accent; }
}
</style>
