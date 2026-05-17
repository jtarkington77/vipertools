<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

interface Host {
  host: string
  hostName: string
  user: string
  port: string
  identityFile: string
  forwardAgent: boolean
  serverAliveInterval: string
  proxyJump: string
  strictHostKeyChecking: string
}

const { copy } = useCopy();

function blank(): Host {
  return {
    host: '', hostName: '', user: '', port: '', identityFile: '',
    forwardAgent: false, serverAliveInterval: '', proxyJump: '', strictHostKeyChecking: '',
  };
}

const hosts = ref<Host[]>([{
  host: 'myserver', hostName: '203.0.113.10', user: 'deploy', port: '22',
  identityFile: '~/.ssh/id_ed25519', forwardAgent: false, serverAliveInterval: '60',
  proxyJump: '', strictHostKeyChecking: '',
}]);

const strictOpts = [
  { label: '(default)', value: '' },
  { label: 'yes', value: 'yes' },
  { label: 'no', value: 'no' },
  { label: 'accept-new', value: 'accept-new' },
];

function addHost() {
  hosts.value.push(blank());
}
function removeHost(i: number) {
  hosts.value.splice(i, 1);
}

const presets: Record<string, Host> = {
  GitHub: { ...blank(), host: 'github.com', hostName: 'github.com', user: 'git', identityFile: '~/.ssh/id_ed25519' },
  GitLab: { ...blank(), host: 'gitlab.com', hostName: 'gitlab.com', user: 'git', identityFile: '~/.ssh/id_ed25519' },
  Bastion: { ...blank(), host: 'internal-*', hostName: '', user: 'ubuntu', proxyJump: 'bastion', strictHostKeyChecking: 'accept-new' },
};
function applyPreset(name: string) {
  hosts.value.push({ ...presets[name] });
}

const config = computed(() => {
  return hosts.value.map((h) => {
    const lines: string[] = [`Host ${h.host || 'unnamed'}`];
    const add = (k: string, v: string) => {
      if (v.trim() !== '') {
        lines.push(`    ${k} ${v.trim()}`);
      }
    };
    add('HostName', h.hostName);
    add('User', h.user);
    add('Port', h.port);
    add('IdentityFile', h.identityFile);
    if (h.forwardAgent) {
      lines.push('    ForwardAgent yes');
    }
    add('ServerAliveInterval', h.serverAliveInterval);
    add('ProxyJump', h.proxyJump);
    add('StrictHostKeyChecking', h.strictHostKeyChecking);
    return lines.join('\n');
  }).join('\n\n') + '\n';
});

function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([config.value], { type: 'text/plain' }));
  a.download = 'config';
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div class="tool">
    <c-card>
      <div class="presets">
        <span class="lbl">Add preset:</span>
        <c-button size="small" @click="applyPreset('GitHub')">
          GitHub
        </c-button>
        <c-button size="small" @click="applyPreset('GitLab')">
          GitLab
        </c-button>
        <c-button size="small" @click="applyPreset('Bastion')">
          Bastion host
        </c-button>
      </div>
    </c-card>

    <c-card v-for="(h, i) in hosts" :key="i" mt-3 :title="`Host: ${h.host || 'unnamed'}`">
      <div class="grid">
        <c-input-text v-model:value="h.host" label="Host (alias / pattern)" placeholder="myserver" />
        <c-input-text v-model:value="h.hostName" label="HostName" placeholder="203.0.113.10" />
        <c-input-text v-model:value="h.user" label="User" placeholder="deploy" />
        <c-input-text v-model:value="h.port" label="Port" placeholder="22" />
        <c-input-text v-model:value="h.identityFile" label="IdentityFile" placeholder="~/.ssh/id_ed25519" />
        <c-input-text v-model:value="h.serverAliveInterval" label="ServerAliveInterval" placeholder="60" />
        <c-input-text v-model:value="h.proxyJump" label="ProxyJump" placeholder="bastion" />
        <c-select v-model:value="h.strictHostKeyChecking" :options="strictOpts" label="StrictHostKeyChecking" />
      </div>
      <div class="row">
        <n-checkbox v-model:checked="h.forwardAgent">
          ForwardAgent
        </n-checkbox>
        <c-button size="small" variant="text" :disabled="hosts.length === 1" @click="removeHost(i)">
          Remove host
        </c-button>
      </div>
    </c-card>

    <c-button mt-3 @click="addHost">
      + Add host
    </c-button>

    <c-card mt-4 title="~/.ssh/config preview">
      <pre class="out">{{ config }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(config, { notificationMessage: 'Config copied' })">
          Copy
        </c-button>
        <c-button size="small" @click="download">
          Download config
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 880px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.presets { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.presets .lbl { color: #6f9f9b; font-size: 13px; }
.row { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; gap: 10px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
