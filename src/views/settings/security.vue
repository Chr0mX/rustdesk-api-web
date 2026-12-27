<template>
  <div class="security-settings-page" v-loading="isLoading">
    <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px;">
      <template #title>{{ T('SecurityTip') }}</template>
    </el-alert>

    <el-card shadow="hover">
      <el-form label-width="180px" label-position="left">
        <el-form-item :label="T('TrustedProxy')">
          <el-input v-model="form.trust_proxy" placeholder="192.168.1.10, 10.0.0.0/24"/>
          <div class="field-hint">{{ T('TrustedProxyTip') }}</div>
        </el-form-item>
        <el-form-item :label="T('ClientIpHeader')">
          <el-radio-group v-model="form.client_ip_header">
            <el-radio value="X-Forwarded-For">{{ T('ClientIpHeaderStandard') }}</el-radio>
            <el-radio value="CF-Connecting-IP">{{ T('ClientIpHeaderCloudflare') }}</el-radio>
          </el-radio-group>
          <div class="field-hint">{{ T('ClientIpHeaderTip') }}</div>
        </el-form-item>
        <el-form-item :label="T('BanThreshold')">
          <el-input-number v-model="form.ban_threshold" :min="0" :max="1000" :precision="0"/>
          <div class="field-hint">{{ T('BanThresholdTip') }}</div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit">{{ T('Save') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover" style="margin-top: 16px;">
      <template #header>{{ T('RequestSeenTitle') }}</template>
      <el-form label-width="180px" label-position="left">
        <el-form-item :label="T('VisitorIp')">
          <el-input :model-value="seen.client_ip" disabled/>
          <div class="field-hint">{{ T('VisitorIpTip') }}</div>
        </el-form-item>
        <el-form-item :label="T('ConnectionIp')">
          <el-input :model-value="seen.connection_ip" disabled/>
        </el-form-item>
        <el-form-item label="X-Forwarded-For">
          <el-input :model-value="seen.forwarded_for || '-'" disabled/>
        </el-form-item>
        <el-form-item label="CF-Connecting-IP">
          <el-input :model-value="seen.cloudflare_ip || '-'" disabled/>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card shadow="hover" style="margin-top: 16px;">
      <template #header>{{ T('RetentionTitle') }}</template>
      <el-form label-width="180px" label-position="left">
        <el-form-item :label="T('RetentionDays')">
          <el-input-number v-model="retentionDays" :min="0" :max="3650" :precision="0"/>
          <div class="field-hint">{{ T('RetentionTip') }}</div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleRetention">{{ T('Save') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { getRetention, saveRetention } from '@/api/insight'
  import { T } from '@/utils/i18n'
  import { security as getSecurityConfig, updateSecurityConfig } from '@/api/config'

  const isLoading = ref(true)

  const form = reactive({
    trust_proxy: '',
    client_ip_header: 'X-Forwarded-For',
    ban_threshold: 0,
  })
  const seen = reactive({
    client_ip: '',
    connection_ip: '',
    forwarded_for: '',
    cloudflare_ip: '',
  })

  const fetchConfig = async () => {
    const res = await getSecurityConfig().catch(_ => false)
    if (res) {
      form.trust_proxy = res.data.trust_proxy
      form.client_ip_header = res.data.client_ip_header
      form.ban_threshold = res.data.ban_threshold
      seen.client_ip = res.data.client_ip
      seen.connection_ip = res.data.connection_ip
      seen.forwarded_for = res.data.forwarded_for
      seen.cloudflare_ip = res.data.cloudflare_ip
    }
    isLoading.value = false
  }
  onMounted(fetchConfig)

  const retentionDays = ref(0)
  onMounted(async () => {
    const res = await getRetention().catch(_ => false)
    if (res) {
      retentionDays.value = res.data.days
    }
  })
  const handleRetention = async () => {
    // Deleting is immediate and cannot be undone.
    if (retentionDays.value) {
      const ok = await ElMessageBox.confirm(T('RetentionConfirm'), {
        confirmButtonText: T('Confirm'), cancelButtonText: T('Cancel'), type: 'warning',
      }).catch(_ => false)
      if (!ok) {
        return
      }
    }
    if (await saveRetention(retentionDays.value || 0).catch(_ => false)) {
      ElMessage.success(T('SaveSuccess'))
    }
  }

  const handleSubmit = async () => {
    const res = await updateSecurityConfig({ ...form, ban_threshold: form.ban_threshold || 0 }).catch(_ => false)
    if (res) {
      ElMessage.success(T('SaveSuccess'))
      await fetchConfig()
    }
  }
</script>

<style scoped>
.field-hint {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
