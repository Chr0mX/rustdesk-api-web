<template>
  <div class="alerts-page" v-loading="isLoading">
    <el-card shadow="hover">
      <template #header>{{ T('AlertEvents') }}</template>
      <el-checkbox-group v-model="form.events" class="events">
        <el-checkbox v-for="e in events" :key="e" :value="e">{{ T('Event_' + e) }}</el-checkbox>
      </el-checkbox-group>
      <el-form label-width="220px" label-position="left" class="repeat">
        <el-form-item :label="T('ConnectionRepeat')">
          <el-input-number v-model="form.connection_repeat_minutes" :min="0" :max="1440" :precision="0"/>
          <div class="field-hint">{{ T('ConnectionRepeatTip') }}</div>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="hover">
      <template #header>{{ T('Email') }}</template>
      <el-form label-width="160px" label-position="left">
        <el-form-item :label="T('Enabled')"><el-switch v-model="form.email.enabled"/></el-form-item>
        <template v-if="form.email.enabled">
          <el-form-item :label="T('SmtpServer')"><el-input v-model="form.email.host" placeholder="smtp.example.com"/></el-form-item>
          <el-form-item :label="T('Port')">
            <el-input-number v-model="form.email.port" :min="1" :max="65535"/>
          </el-form-item>
          <el-form-item :label="T('Username')"><el-input v-model="form.email.username" autocomplete="off"/></el-form-item>
          <el-form-item :label="T('Password')">
            <el-input v-model="form.email.password" type="password" show-password autocomplete="new-password"
                      :placeholder="hasPassword ? T('LeaveToKeep') : ''"/>
          </el-form-item>
          <el-form-item :label="T('Sender')"><el-input v-model="form.email.from" placeholder="rustdesk@example.com"/></el-form-item>
          <el-form-item :label="T('Recipient')"><el-input v-model="form.email.to" placeholder="you@example.com"/></el-form-item>
        </template>
      </el-form>
    </el-card>

    <el-card shadow="hover">
      <template #header>{{ T('Webhooks') }}</template>
      <div v-for="(w, i) in form.webhooks" :key="i" class="webhook">
        <el-switch v-model="w.enabled"/>
        <el-select v-model="w.type" class="webhook-type">
          <el-option v-for="t in types" :key="t" :value="t" :label="typeNames[t] || t"/>
        </el-select>
        <template v-if="w.type === 'telegram'">
          <el-input v-model="w.bot_token" class="webhook-url" :placeholder="T('BotToken')"/>
          <el-input v-model="w.chat_id" class="webhook-chat" :placeholder="T('ChatId')"/>
        </template>
        <el-input v-else v-model="w.secret_url" class="webhook-url" :placeholder="T('WebhookUrl')"/>
        <el-button type="danger" plain @click="form.webhooks.splice(i, 1)">{{ T('Delete') }}</el-button>
      </div>
      <el-button @click="addWebhook">{{ T('AddWebhook') }}</el-button>
    </el-card>

    <el-button type="primary" @click="handleSubmit">{{ T('Save') }}</el-button>
    <el-button :loading="testing" @click="handleTest">{{ T('SendTest') }}</el-button>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { ElMessage } from 'element-plus'
  import { T } from '@/utils/i18n'
  import { getAlerts, saveAlerts, testAlerts } from '@/api/insight'

  const isLoading = ref(true)
  const testing = ref(false)
  const hasPassword = ref(false)
  const events = ref([])
  const types = ref([])
  const typeNames = { discord: 'Discord', slack: 'Slack', telegram: 'Telegram', ntfy: 'ntfy', generic: 'Webhook (JSON)' }
  const emptyEmail = { enabled: false, host: '', port: 587, username: '', password: '', from: '', to: '' }
  const form = reactive({ events: [], email: { ...emptyEmail }, webhooks: [], connection_repeat_minutes: 0 })

  const load = async () => {
    const res = await getAlerts().catch(_ => false)
    if (res) {
      const s = res.data.settings
      events.value = res.data.events
      types.value = res.data.types
      hasPassword.value = res.data.has_password
      form.events = s.events || []
      form.email = { ...emptyEmail, ...s.email, port: s.email.port || 587 }
      form.webhooks = s.webhooks || []
      form.connection_repeat_minutes = s.connection_repeat_minutes || 0
    }
    isLoading.value = false
  }
  onMounted(load)

  const addWebhook = () => form.webhooks.push({ id: '', type: 'discord', enabled: true, secret_url: '', bot_token: '', chat_id: '' })

  const handleSubmit = async () => {
    if (await saveAlerts(form).catch(_ => false)) {
      ElMessage.success(T('SaveSuccess'))
      load()
    }
  }
  const handleTest = async () => {
    testing.value = true
    const res = await testAlerts(form).catch(_ => false)
    testing.value = false
    if (!res) {
      return
    }
    if (res.data.failed?.length) {
      ElMessage.error({ message: res.data.failed.join('; '), duration: 8000 })
    } else {
      ElMessage.success(T('TestSent'))
    }
  }
</script>

<style scoped lang="scss">
.alerts-page .el-card {
  margin-bottom: 16px;
}
.repeat {
  margin-top: 16px;
}
.field-hint {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.events {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.webhook {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}
.webhook-type {
  width: 170px;
}
.webhook-url {
  flex: 1;
  min-width: 220px;
}
.webhook-chat {
  width: 160px;
}
</style>
