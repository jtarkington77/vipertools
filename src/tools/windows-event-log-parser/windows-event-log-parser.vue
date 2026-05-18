<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();
const input = ref('');
const error = ref('');
const fId = ref('');
const fLevel = ref('ALL');
const fSource = ref('');
const keyword = ref('');
const expanded = ref<number | null>(null);

const LEVELS: Record<string, string> = { 1: 'Critical', 2: 'Error', 3: 'Warning', 4: 'Information', 5: 'Verbose', 0: 'Information' };

interface Evt { id: string; time: string; level: string; source: string; computer: string; message: string; raw: string }

const events = computed<Evt[]>(() => {
  error.value = '';
  const txt = input.value.trim();
  if (!txt) {
    return [];
  }
  let doc: Document;
  try {
    // Event Viewer exports a sequence of <Event>…</Event> (not a single root) — wrap it.
    const wrapped = txt.startsWith('<?xml') || /<Events>/.test(txt) ? txt : `<Events>${txt}</Events>`;
    doc = new DOMParser().parseFromString(wrapped, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('XML parse error');
    }
  }
  catch (e: any) {
    error.value = `Could not parse XML: ${e?.message ?? e}. Paste the "Save Selected Events → XML" output.`;
    return [];
  }
  const out: Evt[] = [];
  doc.querySelectorAll('Event').forEach((ev) => {
    const sys = ev.querySelector('System');
    const get = (sel: string) => sys?.querySelector(sel);
    const id = get('EventID')?.textContent?.trim() ?? '';
    const lvl = get('Level')?.textContent?.trim() ?? '';
    const tc = get('TimeCreated');
    const time = tc?.getAttribute('SystemTime') ?? '';
    const prov = get('Provider');
    const source = prov?.getAttribute('Name') ?? '';
    const computer = get('Computer')?.textContent?.trim() ?? '';
    // build message from EventData/Data and RenderingInfo if present
    const rendered = ev.querySelector('RenderingInfo Message')?.textContent?.trim();
    const data: string[] = [];
    ev.querySelectorAll('EventData > Data').forEach((d) => {
      const n = d.getAttribute('Name');
      data.push(`${n ? `${n}=` : ''}${d.textContent?.trim() ?? ''}`);
    });
    out.push({
      id,
      time,
      level: LEVELS[lvl] ?? lvl ?? '',
      source,
      computer,
      message: rendered || data.join('; ') || '(no EventData)',
      raw: new XMLSerializer().serializeToString(ev),
    });
  });
  return out;
});

const sources = computed(() => ['', ...Array.from(new Set(events.value.map(e => e.source))).filter(Boolean)]);

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  return events.value.filter(e =>
    (!fId.value || e.id === fId.value.trim())
    && (fLevel.value === 'ALL' || e.level === fLevel.value)
    && (!fSource.value || e.source === fSource.value)
    && (!q || `${e.id} ${e.source} ${e.computer} ${e.message}`.toLowerCase().includes(q)),
  );
});

function exportCsv() {
  const rows = [['EventID', 'Time', 'Level', 'Source', 'Computer', 'Message'],
    ...filtered.value.map(e => [e.id, e.time, e.level, e.source, e.computer, e.message])];
  copy(rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), { notificationMessage: 'CSV copied' });
}
</script>

<template>
  <div class="tool">
    <c-alert type="info" title="100% client-side" mb-3>
      XML is parsed in your browser only. Use Event Viewer → <em>Save Selected Events</em> → XML, then paste it here.
    </c-alert>
    <c-card>
      <c-input-text v-model:value="input" label="Windows Event Log XML" multiline :rows="8" monospace placeholder="<Event xmlns='http://schemas.microsoft.com/win/2004/08/events/event'>…" />
      <c-alert v-if="error" type="error" mt-3>
        {{ error }}
      </c-alert>
    </c-card>

    <template v-if="events.length">
      <c-card mt-4 title="Events">
        <div class="bar">
          <c-input-text v-model:value="fId" placeholder="Event ID" class="w" />
          <c-select v-model:value="fLevel" :options="['ALL', 'Critical', 'Error', 'Warning', 'Information', 'Verbose'].map(v => ({ label: v, value: v }))" class="w" />
          <c-select v-model:value="fSource" :options="sources.map(s => ({ label: s || 'All sources', value: s }))" class="w2" />
          <c-input-text v-model:value="keyword" placeholder="Keyword…" class="grow" />
          <c-button size="small" @click="exportCsv">
            CSV
          </c-button>
        </div>
        <div class="count">
          {{ filtered.length }} / {{ events.length }} events
        </div>
        <div class="tablewrap">
          <table class="t">
            <thead><tr><th>Event ID</th><th>Time</th><th>Level</th><th>Source</th><th>Message</th></tr></thead>
            <tbody>
              <template v-for="(e, i) in filtered.slice(0, 500)" :key="i">
                <tr class="clk" @click="expanded = expanded === i ? null : i">
                  <td>
                    <a class="eid" :href="`/windows-event-ids?s=${e.id}`" target="_blank" @click.stop>{{ e.id }}</a>
                  </td>
                  <td class="mono nowrap">
                    {{ e.time }}
                  </td>
                  <td><span class="lv" :class="e.level.toLowerCase()">{{ e.level }}</span></td>
                  <td class="mono">
                    {{ e.source }}
                  </td>
                  <td class="msg">
                    {{ e.message.slice(0, 140) }}{{ e.message.length > 140 ? '…' : '' }}
                  </td>
                </tr>
                <tr v-if="expanded === i">
                  <td colspan="5">
                    <pre class="raw">{{ e.raw }}</pre>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <div class="muted">
          Click a row to expand its full XML. Event ID links open the Windows Event ID reference.
        </div>
      </c-card>
    </template>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 1080px; margin: 0 auto; width: 100%; }
.bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.bar .w { width: 120px; }
.bar .w2 { width: 180px; }
.bar .grow { flex: 1; min-width: 150px; }
.count { color: #6f9f9b; font-size: 12px; margin: 8px 0; font-family: 'Courier New', monospace; }
.tablewrap { overflow: auto; max-height: 60vh; }
.t { width: 100%; border-collapse: collapse; font-size: 12px; }
.t th { position: sticky; top: 0; background: #031212; text-align: left; color: #00d4c8; padding: 7px 8px; border-bottom: 1px solid #0a3a3a; }
.t td { padding: 6px 8px; border-bottom: 1px solid #082b2b; color: #e0f0f0; vertical-align: top; }
.clk { cursor: pointer; }
.clk:hover td { background: rgba(0, 212, 200, 0.06); }
.eid { color: #00d4c8; font-family: 'Courier New', monospace; text-decoration: none; }
.eid:hover { text-decoration: underline; }
.mono { font-family: 'Courier New', monospace; }
.nowrap { white-space: nowrap; }
.msg { word-break: break-word; }
.lv { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid; }
.lv.critical, .lv.error { color: #ff5c7c; border-color: #ff5c7c; }
.lv.warning { color: #f5a623; border-color: #f5a623; }
.lv.information { color: #00d4c8; border-color: #00d4c8; }
.lv.verbose { color: #6f9f9b; border-color: #6f9f9b; }
.raw { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px; color: #6f9f9b; font-family: 'Courier New', monospace; font-size: 11px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 300px; overflow: auto; }
.muted { color: #6f9f9b; font-size: 12px; margin-top: 8px; }
</style>
