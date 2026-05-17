<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

interface Mech { id: number; type: string; qualifier: string; value: string }

const mechTypes = ['ip4', 'ip6', 'a', 'mx', 'include', 'ptr', 'exists', 'all'].map(v => ({ label: v, value: v }));
const qualifiers = [
  { label: '+ pass', value: '+' },
  { label: '- fail', value: '-' },
  { label: '~ softfail', value: '~' },
  { label: '? neutral', value: '?' },
];
const needsValue = (t: string) => ['ip4', 'ip6', 'include', 'exists'].includes(t);

let seq = 1;
const mechs = ref<Mech[]>([
  { id: seq++, type: 'ip4', qualifier: '+', value: '192.0.2.0/24' },
  { id: seq++, type: 'include', qualifier: '+', value: '_spf.google.com' },
  { id: seq++, type: 'all', qualifier: '~', value: '' },
]);

function add() {
  mechs.value.push({ id: seq++, type: 'ip4', qualifier: '+', value: '' });
}
function remove(id: number) {
  mechs.value = mechs.value.filter(m => m.id !== id);
}

const record = computed(() => {
  const parts = mechs.value.map((m) => {
    const q = m.qualifier === '+' ? '' : m.qualifier;
    if (m.type === 'all') {
      return `${q}all`;
    }
    return needsValue(m.type) ? `${q}${m.type}:${m.value}` : `${q}${m.type}`;
  });
  return `v=spf1 ${parts.join(' ')}`.trim();
});

const validation = computed(() => {
  const issues: string[] = [];
  const alls = mechs.value.filter(m => m.type === 'all');
  if (alls.length === 0) {
    issues.push('No "all" mechanism — recommended to end the record with ~all or -all.');
  }
  if (alls.length > 1) {
    issues.push('Multiple "all" mechanisms — only the first is evaluated.');
  }
  const lastIsAll = mechs.value[mechs.value.length - 1]?.type === 'all';
  if (alls.length === 1 && !lastIsAll) {
    issues.push('"all" should be the last mechanism — everything after it is ignored.');
  }
  if (mechs.value.filter(m => m.type === 'include' || m.type === 'a' || m.type === 'mx' || m.type === 'ptr' || m.type === 'exists').length > 10) {
    issues.push('More than 10 DNS-querying mechanisms — exceeds the SPF lookup limit (RFC 7208).');
  }
  for (const m of mechs.value) {
    if (needsValue(m.type) && !m.value.trim()) {
      issues.push(`Mechanism "${m.type}" is missing a value.`);
    }
  }
  if (record.value.length > 255) {
    issues.push(`Record is ${record.value.length} chars — a single TXT string is limited to 255.`);
  }
  return issues;
});

const explanations: Record<string, string> = {
  ip4: 'Authorizes an IPv4 address or CIDR range to send mail.',
  ip6: 'Authorizes an IPv6 address or CIDR range to send mail.',
  a: 'Authorizes the domain\'s A/AAAA record IP(s).',
  mx: 'Authorizes the domain\'s MX record IP(s).',
  include: 'Includes another domain\'s SPF policy (e.g. a provider).',
  ptr: 'Authorizes based on reverse DNS — discouraged, slow and unreliable.',
  exists: 'Passes if the given domain resolves — advanced macro use.',
  all: 'Matches everything — the catch-all final result (~all softfail, -all hardfail).',
};
</script>

<template>
  <div class="tool">
    <c-card title="Mechanisms">
      <div v-for="m in mechs" :key="m.id" class="row">
        <c-select v-model:value="m.qualifier" :options="qualifiers" class="w-q" />
        <c-select v-model:value="m.type" :options="mechTypes" class="w-t" />
        <c-input-text v-if="needsValue(m.type)" v-model:value="m.value" placeholder="value (ip / domain)" class="grow" />
        <span v-else class="hint grow">{{ explanations[m.type] }}</span>
        <c-button variant="text" circle title="Remove" @click="remove(m.id)">
          <icon-mdi-close />
        </c-button>
      </div>
      <c-button mt-2 @click="add">
        + Add mechanism
      </c-button>
    </c-card>

    <c-card mt-4 title="SPF record">
      <div class="record">
        <code>{{ record }}</code>
      </div>
      <c-button mt-3 @click="copy(record, { notificationMessage: 'SPF record copied' })">
        Copy record
      </c-button>
      <c-alert v-if="validation.length" type="warning" title="Validation" mt-3>
        <ul class="issues">
          <li v-for="(i, ix) in validation" :key="ix">
            {{ i }}
          </li>
        </ul>
      </c-alert>
      <div v-else class="ok" mt-3>
        ✓ Syntax looks valid.
      </div>
    </c-card>

    <c-card mt-4 title="Mechanism reference">
      <table class="kv">
        <tbody>
          <tr v-for="(d, k) in explanations" :key="k"><td>{{ k }}</td><td>{{ d }}</td></tr>
        </tbody>
      </table>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
.w-q { width: 130px; flex: none; }
.w-t { width: 120px; flex: none; }
.grow { flex: 1 1 200px; min-width: 160px; }
.hint { color: #6f9f9b; font-size: 13px; }
.record { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 12px; }
.record code { color: #00d4c8; font-family: 'Courier New', monospace; word-break: break-all; }
.issues { margin: 0; padding-left: 18px; }
.ok { color: #1fbf75; font-family: 'Courier New', monospace; }
.kv { width: 100%; border-collapse: collapse; }
.kv td { padding: 7px 6px; border-bottom: 1px solid #0a3a3a; vertical-align: top; }
.kv td:first-child { color: #00d4c8; width: 90px; font-family: 'Courier New', monospace; }
</style>
