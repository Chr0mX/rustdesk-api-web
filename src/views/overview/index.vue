<template>
  <div class="overview-page" v-loading="isLoading">
    <el-row :gutter="12">
      <el-col v-for="s in stats" :key="s.label" :xs="12" :sm="8" :md="4">
        <el-card shadow="hover" class="stat">
          <div class="stat-value">{{ s.value }}</div>
          <div class="field-hint">{{ T(s.label) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover">
      <template #header>{{ T('AddDevice') }}</template>
      <p class="field-hint">{{ T('AddDeviceTip') }}</p>
      <div class="add-device">
        <img v-if="qr" :src="qr" class="qr" alt="QR"/>
        <el-form label-position="top" class="add-device-form">
          <el-form-item :label="T('ConfigString')">
            <el-input :model-value="config" readonly>
              <template #append><el-button @click="copy(config, $event)">{{ T('CopyCodes') }}</el-button></template>
            </el-input>
          </el-form-item>
          <el-form-item :label="T('InstallerName')">
            <el-input :model-value="installer" readonly>
              <template #append><el-button @click="copy(installer, $event)">{{ T('CopyCodes') }}</el-button></template>
            </el-input>
          </el-form-item>
          <div v-if="installer.startsWith('rustdesk-host=')" class="field-hint">{{ T('InstallerShortTip') }}</div>
          <div class="field-hint">{{ T('IdServer') }}: {{ server.host }} · {{ T('ApiServer') }}: {{ server.api }}</div>
        </el-form>
      </div>
    </el-card>

    <el-row :gutter="12">
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>{{ T('RecentSignIns') }}</template>
          <el-table :data="data.recent_signins" border size="small">
            <el-table-column prop="created_at" :label="T('CreatedAt')" min-width="140"/>
            <el-table-column prop="ip" label="IP" min-width="110"/>
            <el-table-column prop="client" :label="T('Client')" min-width="90"/>
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>{{ T('RecentAlarms') }}</template>
          <el-table :data="data.recent_alarms" border size="small">
            <el-table-column prop="created_at" :label="T('CreatedAt')" min-width="140"/>
            <el-table-column :label="T('Type')" min-width="140">
              <template #default="{ row }">{{ T('Alarm_' + row.typ) }}</template>
            </el-table-column>
            <el-table-column prop="ip" label="IP" min-width="110"/>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover">
      <template #header>{{ T('Versions') }}</template>
      <el-tag v-for="v in data.versions" :key="v.version" class="version">{{ v.version || '?' }} × {{ v.count }}</el-tag>
      <div class="field-hint">{{ T('ConsoleVersion') }}: {{ data.server_version }}</div>
    </el-card>
  </div>
</template>

<script setup>
  import { computed, onActivated, onMounted, reactive, ref } from 'vue'
  import QRCode from 'qrcode'
  import { T } from '@/utils/i18n'
  import { handleClipboard } from '@/utils/clipboard'
  import { configString, installerName, qrPayload } from '@/utils/clientConfig'
  import { overview } from '@/api/insight'
  import { server as getServerConfig } from '@/api/config'

  const isLoading = ref(true)
  const data = reactive({ recent_signins: [], recent_alarms: [], versions: [] })
  const server = reactive({ host: '', relay: '', api: '', key: '' })
  const qr = ref('')

  const config = computed(() => server.host ? configString(server) : '')
  const installer = computed(() => server.host ? installerName(server) : '')
  const stats = computed(() => [
    { label: 'DevicesOnline', value: `${data.devices_online ?? 0} / ${data.devices_total ?? 0}` },
    { label: 'LiveSessions', value: data.live_connections ?? 0 },
    { label: 'FailedSignIns24h', value: data.failed_signins_24h ?? 0 },
    { label: 'Alarms24h', value: data.alarms_24h ?? 0 },
    { label: 'Users', value: data.users ?? 0 },
  ])

  const load = async () => {
    const [stats_, cfg] = await Promise.all([overview().catch(_ => false), getServerConfig().catch(_ => false)])
    if (stats_) {
      Object.assign(data, stats_.data)
    }
    if (cfg) {
      Object.assign(server, { host: cfg.data.id_server, relay: cfg.data.relay_server, api: cfg.data.api_server, key: cfg.data.key })
      qr.value = await QRCode.toDataURL(qrPayload(server), { margin: 2, width: 200 })
    }
    isLoading.value = false
  }
  onMounted(load)
  onActivated(load)

  const copy = (text, event) => handleClipboard(text, event)
</script>

<style scoped lang="scss">
.overview-page {
  .el-card {
    margin-bottom: 12px;
  }
}
.field-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.stat {
  text-align: center;
}
.stat-value {
  font-size: 24px;
  font-weight: 600;
}
.add-device {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-start;
}
.add-device-form {
  flex: 1;
  min-width: 240px;
}
.qr {
  width: 200px;
  max-width: 100%;
}
.version {
  margin: 0 8px 8px 0;
}
</style>
