<template>
  <div class="policy-page" v-loading="isLoading">
    <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px;">
      <template #title>{{ T('PolicyTip') }}</template>
    </el-alert>
    <el-card shadow="hover">
      <el-form label-width="220px" label-position="left">
        <el-form-item v-for="name in names" :key="name" :label="T('Policy_' + name)">
          <el-input-number v-if="choices[name] === null" :model-value="Number(form[name] || 0)" :min="0" :max="10080"
                           @update:model-value="(v) => form[name] = v ? String(v) : ''"/>
          <el-select v-else v-model="form[name]" class="choice">
            <el-option value="" :label="T('PolicyUnmanaged')"/>
            <el-option v-for="v in choices[name]" :key="v" :value="v" :label="T('PolicyValue_' + v)"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit">{{ T('Save') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { T } from '@/utils/i18n'
  import { getPolicy, savePolicy } from '@/api/insight'

  const isLoading = ref(true)
  const choices = ref({})
  const form = reactive({})
  // The settings people reach for first come first.
  const order = ['approve-mode', 'verification-method', 'enable-keyboard', 'enable-clipboard', 'enable-file-transfer',
    'enable-audio', 'enable-camera', 'enable-terminal', 'enable-tunnel', 'enable-remote-printer', 'enable-remote-restart',
    'enable-record-session', 'enable-block-input', 'allow-remote-config-modification', 'direct-server',
    'enable-lan-discovery', 'allow-auto-disconnect', 'auto-disconnect-timeout']
  const names = computed(() => order.filter(n => n in choices.value))

  const load = async () => {
    const res = await getPolicy().catch(_ => false)
    if (res) {
      choices.value = res.data.choices
      Object.keys(res.data.choices).forEach(n => { form[n] = res.data.policy.options[n] || '' })
    }
    isLoading.value = false
  }
  onMounted(load)

  const handleSubmit = async () => {
    const ok = await ElMessageBox.confirm(T('PolicyConfirm'), {
      confirmButtonText: T('Confirm'), cancelButtonText: T('Cancel'), type: 'warning',
    }).catch(_ => false)
    if (ok && await savePolicy({ ...form }).catch(_ => false)) {
      ElMessage.success(T('SaveSuccess'))
      load()
    }
  }
</script>

<style scoped>
.choice {
  width: min(320px, 100%);
}
</style>
