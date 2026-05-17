<script setup lang="ts">
import { computed, ref } from 'vue';
import { useCopy } from '@/composable/copy';

const { copy } = useCopy();

const registry = ref('dockerhub');
const registryOpts = [
  { label: 'Docker Hub', value: 'dockerhub' },
  { label: 'GitHub (ghcr.io)', value: 'ghcr' },
  { label: 'GitLab Registry', value: 'gitlab' },
  { label: 'AWS ECR', value: 'ecr' },
  { label: 'Google GCR', value: 'gcr' },
  { label: 'Azure ACR', value: 'acr' },
  { label: 'Custom', value: 'custom' },
];

const namespace = ref('myorg');
const image = ref('myapp');
const tag = ref('latest');
const customHost = ref('registry.example.com');
const ecrAccount = ref('123456789012');
const ecrRegion = ref('us-east-1');
const acrName = ref('myregistry');
const gcrProject = ref('my-project');

const host = computed(() => {
  switch (registry.value) {
    case 'dockerhub': return 'docker.io';
    case 'ghcr': return 'ghcr.io';
    case 'gitlab': return 'registry.gitlab.com';
    case 'ecr': return `${ecrAccount.value}.dkr.ecr.${ecrRegion.value}.amazonaws.com`;
    case 'gcr': return 'gcr.io';
    case 'acr': return `${acrName.value}.azurecr.io`;
    case 'custom': return customHost.value;
  }
  return '';
});

const repoPath = computed(() => {
  const img = image.value.trim() || 'image';
  if (registry.value === 'gcr') {
    return `${gcrProject.value}/${img}`;
  }
  if (registry.value === 'ecr') {
    return img;
  }
  const ns = namespace.value.trim();
  return ns ? `${ns}/${img}` : img;
});

const fullRef = computed(() => {
  const base = registry.value === 'dockerhub' ? repoPath.value : `${host.value}/${repoPath.value}`;
  return `${base}:${tag.value.trim() || 'latest'}`;
});

const pullCmd = computed(() => `docker pull ${fullRef.value}`);
const pushCmd = computed(() => `docker push ${fullRef.value}`);
const tagCmd = computed(() => `docker tag local-image:latest ${fullRef.value}`);

const loginCmd = computed(() => {
  switch (registry.value) {
    case 'dockerhub': return 'docker login -u <username>';
    case 'ghcr': return 'echo $CR_PAT | docker login ghcr.io -u <username> --password-stdin';
    case 'gitlab': return 'docker login registry.gitlab.com -u <username>';
    case 'ecr': return `aws ecr get-login-password --region ${ecrRegion.value} | docker login --username AWS --password-stdin ${host.value}`;
    case 'gcr': return 'gcloud auth configure-docker';
    case 'acr': return `az acr login --name ${acrName.value}`;
    case 'custom': return `docker login ${customHost.value} -u <username>`;
  }
  return '';
});

const rows = computed(() => [
  { label: 'Full image reference', value: fullRef.value },
  { label: 'Login', value: loginCmd.value },
  { label: 'Tag', value: tagCmd.value },
  { label: 'Push', value: pushCmd.value },
  { label: 'Pull', value: pullCmd.value },
]);
</script>

<template>
  <div class="tool">
    <c-card>
      <c-select v-model:value="registry" :options="registryOpts" label="Registry" mb-3 />
      <div class="grid">
        <c-input-text v-if="!['gcr', 'ecr'].includes(registry)" v-model:value="namespace" label="Username / org" />
        <c-input-text v-model:value="image" label="Image name" />
        <c-input-text v-model:value="tag" label="Tag" />
        <c-input-text v-if="registry === 'custom'" v-model:value="customHost" label="Registry host" />
        <c-input-text v-if="registry === 'ecr'" v-model:value="ecrAccount" label="AWS account ID" />
        <c-input-text v-if="registry === 'ecr'" v-model:value="ecrRegion" label="AWS region" />
        <c-input-text v-if="registry === 'acr'" v-model:value="acrName" label="ACR name" />
        <c-input-text v-if="registry === 'gcr'" v-model:value="gcrProject" label="GCP project" />
      </div>
    </c-card>

    <c-card mt-4 title="Commands">
      <div v-for="r in rows" :key="r.label" class="cr">
        <div class="cl">
          {{ r.label }}
        </div>
        <code>{{ r.value }}</code>
        <c-button size="small" variant="text" @click="copy(r.value, { notificationMessage: r.label + ' copied' })">
          Copy
        </c-button>
      </div>
    </c-card>
  </div>
</template>

<style scoped lang="less">
.tool { max-width: 860px; margin: 0 auto; width: 100%; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.cr { display: grid; grid-template-columns: 170px 1fr auto; gap: 12px; align-items: center; padding: 7px 0; border-bottom: 1px solid #0a2a2a; }
.cr .cl { color: #6f9f9b; font-size: 13px; }
.cr code { background: #020d0d; border: 1px solid #0a3a3a; border-radius: 4px; padding: 7px 10px; color: #00d4c8; font-family: 'Courier New', monospace; font-size: 12px; word-break: break-all; }
</style>
