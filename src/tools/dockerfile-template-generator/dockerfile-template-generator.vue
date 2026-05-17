<script setup lang="ts">
import { computed, ref } from 'vue';
import { STACKS, generateDockerfile } from './dockerfile-template-generator.service';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const stack = ref('Node.js');
const stackOpts = STACKS.map(s => ({ label: s, value: s }));
const multiStage = ref(true);
const nonRoot = ref(true);
const healthcheck = ref(true);
const includeIgnore = ref(true);

const out = computed(() => generateDockerfile(stack.value, {
  multiStage: multiStage.value,
  nonRoot: nonRoot.value,
  healthcheck: healthcheck.value,
}));

function download(content: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
</script>

<template>
  <div class="tool">
    <c-card>
      <c-select v-model:value="stack" :options="stackOpts" label="Stack" mb-3 />
      <div class="opts">
        <n-checkbox v-model:checked="multiStage">
          Multi-stage build
        </n-checkbox>
        <n-checkbox v-model:checked="nonRoot">
          Non-root user
        </n-checkbox>
        <n-checkbox v-model:checked="healthcheck">
          Include HEALTHCHECK
        </n-checkbox>
        <n-checkbox v-model:checked="includeIgnore">
          Include .dockerignore
        </n-checkbox>
      </div>
    </c-card>

    <c-card mt-4 title="Dockerfile">
      <pre class="out">{{ out.dockerfile }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(out.dockerfile, { notificationMessage: 'Dockerfile copied' })">
          Copy
        </c-button>
        <c-button size="small" @click="download(out.dockerfile, 'Dockerfile')">
          Download Dockerfile
        </c-button>
      </div>
    </c-card>

    <c-card v-if="includeIgnore" mt-4 title=".dockerignore">
      <pre class="out">{{ out.dockerignore }}</pre>
      <div class="actions">
        <c-button size="small" @click="copy(out.dockerignore, { notificationMessage: '.dockerignore copied' })">
          Copy
        </c-button>
        <c-button size="small" @click="download(out.dockerignore, '.dockerignore')">
          Download .dockerignore
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.opts { display: flex; flex-wrap: wrap; gap: 16px; }
.out { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 10px 12px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; margin: 0; }
.actions { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
</style>
