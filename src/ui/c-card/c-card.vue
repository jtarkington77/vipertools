<script lang="ts" setup>
import { useTheme } from './c-card.theme';

const props = defineProps<{
  title?: string
}>();

const { title } = toRefs(props);

const theme = useTheme();
</script>

<template>
  <div class="c-card">
    <div v-if="title" class="c-card-title">
      {{ title }}
    </div>
    <slot />
  </div>
</template>

<style lang="less" scoped>
.c-card {
  background-color: v-bind('theme.backgroundColor');
  border: 1px solid v-bind('theme.borderColor');
  border-radius: 4px;
  padding: 20px 24px;
  box-shadow: 0 0 10px rgba(0, 212, 200, 0.1);

  &-title {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 20px;
    color: #00d4c8;
  }
}
</style>
