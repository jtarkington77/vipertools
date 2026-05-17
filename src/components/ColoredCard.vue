<script setup lang="ts">
import type { Component } from 'vue';

const props = defineProps<{ icon: Component; title: string }>();
const { icon, title } = toRefs(props);
</script>

<template>
  <c-card class="colored-card">
    <n-icon class="icon" size="40" :component="icon" />
    <n-h3 class="title">
      <n-ellipsis>{{ title }}</n-ellipsis>
    </n-h3>

    <div class="description">
      <n-ellipsis :line-clamp="2" :tooltip="false">
        <slot />
      </n-ellipsis>
    </div>
  </c-card>
</template>

<style lang="less" scoped>
.colored-card {
  background: #031212;
  color: #e0f0f0;
  border: 1px solid #0a3a3a;
  box-shadow: 0 0 10px rgba(0, 212, 200, 0.1);
  transition: box-shadow ease 0.25s, border-color ease 0.25s;

  &:hover {
    border-color: #00d4c8;
    box-shadow: 0 0 16px rgba(0, 212, 200, 0.3);
  }

  .icon {
    color: #00d4c8;
    opacity: 0.85;
  }

  .title {
    color: #00d4c8;
    font-family: 'Courier New', 'Courier', ui-monospace, monospace;
    text-shadow: 0 0 6px rgba(0, 212, 200, 0.35);
    margin: 5px 0;
  }

  .description {
    color: #e0f0f0;
    opacity: 0.75;

    margin: 5px 0;

    ::v-deep(a) {
      color: #00d4c8;
      text-decoration: underline;
      font-weight: bold;
      transition: color ease 0.2s;

      &:hover {
        color: #2ce8db;
      }
    }
  }
}
</style>
