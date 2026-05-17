<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

interface Rule {
  action: 'allow' | 'deny' | 'drop'
  direction: 'in' | 'out'
  protocol: 'tcp' | 'udp' | 'both' | 'icmp'
  source: string
  dest: string
  port: string
}

const { copy } = useCopy();

function blank(): Rule {
  return { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '' };
}

const rules = ref<Rule[]>([
  { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '22' },
  { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '443' },
]);

const fw = ref<'iptables' | 'nftables' | 'ufw' | 'windows'>('iptables');
const fwOpts = [
  { label: 'iptables', value: 'iptables' },
  { label: 'nftables', value: 'nftables' },
  { label: 'ufw', value: 'ufw' },
  { label: 'Windows Firewall', value: 'windows' },
];
const actionOpts = ['allow', 'deny', 'drop'].map(v => ({ label: v, value: v }));
const dirOpts = [{ label: 'inbound', value: 'in' }, { label: 'outbound', value: 'out' }];
const protoOpts = ['tcp', 'udp', 'both', 'icmp'].map(v => ({ label: v, value: v }));

function addRule() {
  rules.value.push(blank());
}
function removeRule(i: number) {
  rules.value.splice(i, 1);
}

const presets: Record<string, Rule[]> = {
  'Web server': [
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '22' },
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '80' },
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '443' },
  ],
  'SSH hardening': [
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '10.0.0.0/8', dest: '', port: '22' },
    { action: 'drop', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '22' },
  ],
  'Docker host': [
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '22' },
    { action: 'allow', direction: 'in', protocol: 'tcp', source: '', dest: '', port: '2376' },
  ],
};
function applyPreset(name: string) {
  rules.value = presets[name].map(r => ({ ...r }));
}

const protoList = (p: Rule['protocol']) => (p === 'both' ? ['tcp', 'udp'] : [p]);

function genIptables(r: Rule): string[] {
  const chain = r.direction === 'in' ? 'INPUT' : 'OUTPUT';
  const target = r.action === 'allow' ? 'ACCEPT' : r.action === 'deny' ? 'REJECT' : 'DROP';
  return protoList(r.protocol).map((pr) => {
    let line = `iptables -A ${chain}`;
    if (r.source) {
      line += ` -s ${r.source}`;
    }
    if (r.dest) {
      line += ` -d ${r.dest}`;
    }
    if (pr === 'icmp') {
      line += ' -p icmp';
    }
    else {
      line += ` -p ${pr}`;
      if (r.port) {
        line += ` --dport ${r.port.replace('-', ':')}`;
      }
    }
    return `${line} -j ${target}`;
  });
}

function genNft(r: Rule): string[] {
  const hook = r.direction === 'in' ? 'input' : 'output';
  const verdict = r.action === 'allow' ? 'accept' : r.action === 'deny' ? 'reject' : 'drop';
  return protoList(r.protocol).map((pr) => {
    let line = `nft add rule inet filter ${hook}`;
    if (r.source) {
      line += ` ip saddr ${r.source}`;
    }
    if (r.dest) {
      line += ` ip daddr ${r.dest}`;
    }
    if (pr === 'icmp') {
      line += ' ip protocol icmp';
    }
    else {
      line += ` ${pr} dport ${r.port ? r.port.replace('-', '-') : '0-65535'}`;
    }
    return `${line} ${verdict}`;
  });
}

function genUfw(r: Rule): string[] {
  const act = r.action === 'allow' ? 'allow' : r.action === 'deny' ? 'deny' : 'deny';
  const dir = r.direction === 'in' ? 'in' : 'out';
  return protoList(r.protocol).map((pr) => {
    if (pr === 'icmp') {
      return `# ufw: ICMP is managed in /etc/ufw/before.rules (no direct CLI rule)`;
    }
    let line = `ufw ${act} ${dir}`;
    if (r.source) {
      line += ` from ${r.source}`;
    }
    if (r.dest) {
      line += ` to ${r.dest}`;
    }
    line += r.port ? ` port ${r.port} proto ${pr}` : ` proto ${pr}`;
    return line;
  });
}

function genWindows(r: Rule): string[] {
  const dir = r.direction === 'in' ? 'in' : 'out';
  const act = r.action === 'allow' ? 'allow' : 'block';
  return protoList(r.protocol).map((pr) => {
    const proto = pr === 'icmp' ? 'icmpv4' : pr;
    let line = `netsh advfirewall firewall add rule name="vt-${r.direction}-${r.port || proto}" dir=${dir} action=${act} protocol=${proto}`;
    if (pr !== 'icmp' && r.port) {
      line += ` localport=${r.port}`;
    }
    if (r.source) {
      line += ` remoteip=${r.source}`;
    }
    return line;
  });
}

const output = computed(() => {
  const gen = { iptables: genIptables, nftables: genNft, ufw: genUfw, windows: genWindows }[fw.value];
  const lines = rules.value.flatMap(r => gen(r));
  let header = '';
  if (fw.value === 'nftables') {
    header = 'nft add table inet filter\nnft add chain inet filter input { type filter hook input priority 0 \\; }\nnft add chain inet filter output { type filter hook output priority 0 \\; }\n';
  }
  return header + lines.join('\n') + '\n';
});

function download() {
  const ext = fw.value === 'windows' ? 'bat' : 'sh';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([output.value], { type: 'text/plain' }));
  a.download = `firewall-rules.${ext}`;
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="presets">
        <span class="lbl">Preset:</span>
        <c-button v-for="(_v, name) in presets" :key="name" size="small" @click="applyPreset(name)">
          {{ name }}
        </c-button>
      </div>
    </c-card>

    <c-card v-for="(r, i) in rules" :key="i" mt-3 :title="`Rule ${i + 1}`">
      <div class="grid">
        <c-select v-model:value="r.action" :options="actionOpts" label="Action" />
        <c-select v-model:value="r.direction" :options="dirOpts" label="Direction" />
        <c-select v-model:value="r.protocol" :options="protoOpts" label="Protocol" />
        <c-input-text v-model:value="r.source" label="Source IP/CIDR" placeholder="any" />
        <c-input-text v-model:value="r.dest" label="Destination IP/CIDR" placeholder="any" />
        <c-input-text v-model:value="r.port" label="Port / range" placeholder="443 or 8000-8100" :disabled="r.protocol === 'icmp'" />
      </div>
      <div class="row">
        <c-button size="small" variant="text" :disabled="rules.length === 1" @click="removeRule(i)">
          Remove rule
        </c-button>
      </div>
    </c-card>

    <c-button mt-3 @click="addRule">
      + Add rule
    </c-button>

    <c-card mt-4 title="Ruleset output">
      <c-buttons-select v-model:value="fw" :options="fwOpts" label="Firewall" mb-3 />
      <pre class="out">{{ output }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(output, { notificationMessage: 'Ruleset copied' })">
          Copy
        </c-button>
        <c-button size="small" @click="download">
          Download
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 900px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.presets { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.presets .lbl { color: #6f9f9b; font-size: 13px; }
.row { display: flex; justify-content: flex-end; margin-top: 10px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
