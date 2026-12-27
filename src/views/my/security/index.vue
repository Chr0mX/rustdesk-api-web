<template>
  <div class="my-security-page">
    <el-card shadow="hover" v-loading="tfaLoading">
      <template #header>{{ T('TwoFactor') }}</template>
      <p class="field-hint">{{ T('TwoFactorScope') }}</p>
      <div class="tfa-row">
        <el-tag :type="tfa.enabled ? 'success' : 'info'">{{ T(tfa.enabled ? 'TwoFactorOn' : 'TwoFactorOff') }}</el-tag>
        <span v-if="tfa.enabled" class="field-hint">{{ T('RecoveryLeft') }}: {{ tfa.recovery_left }}</span>
        <el-button v-if="tfa.enabled" type="danger" @click="openDialog('disable')">{{ T('TwoFactorTurnOff') }}</el-button>
        <el-button v-else type="primary" @click="openDialog('password')">{{ T('TwoFactorSetUp') }}</el-button>
      </div>
    </el-card>

    <el-card shadow="hover" style="margin-top: 16px;">
      <template #header>
        <div class="card-head">
          <span>{{ T('SignedInDevices') }}</span>
          <el-button type="danger" plain :disabled="sessions.length < 2" @click="revoke(0)">{{ T('SignOutOthers') }}</el-button>
        </div>
      </template>
      <el-table :data="sessions" v-loading="sessionsLoading" border>
        <el-table-column :label="T('Client')" min-width="180">
          <template #default="{ row }">
            {{ clientName(row) }}
            <el-tag v-if="row.current" size="small" type="success">{{ T('ThisDevice') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="device_id" :label="T('Peer')" min-width="120"/>
        <el-table-column prop="ip" label="IP" min-width="130"/>
        <el-table-column prop="created_at" :label="T('SignedInAt')" min-width="160"/>
        <el-table-column :label="T('ExpiresAt')" min-width="160">
          <template #default="{ row }">{{ formatTime(row.expired_at) }}</template>
        </el-table-column>
        <el-table-column :label="T('Actions')" width="120" align="center">
          <template #default="{ row }">
            <el-button v-if="!row.current" type="danger" @click="revoke(row.id)">{{ T('SignOut') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialog.visible" :title="T('TwoFactor')" width="min(440px, 94vw)" :close-on-click-modal="false">
      <el-form label-position="top" @submit.prevent="submitDialog">
        <template v-if="dialog.step === 'password' || dialog.step === 'disable'">
          <el-form-item :label="T('Password')">
            <el-input v-model="dialog.password" type="password" show-password autocomplete="current-password"/>
          </el-form-item>
        </template>
        <template v-if="dialog.step === 'scan'">
          <p>{{ T('TwoFactorScan') }}</p>
          <img v-if="dialog.qr" :src="dialog.qr" class="qr" alt="QR"/>
          <el-form-item :label="T('TwoFactorManualKey')">
            <el-input :model-value="dialog.secret" readonly/>
          </el-form-item>
        </template>
        <template v-if="dialog.step === 'scan' || dialog.step === 'disable'">
          <el-form-item :label="T('TwoFactorCode')">
            <el-input v-model="dialog.code" autocomplete="one-time-code"/>
          </el-form-item>
        </template>
        <template v-if="dialog.step === 'recovery'">
          <p>{{ T('RecoveryCodesTip') }}</p>
          <pre class="codes">{{ dialog.recovery.join('\n') }}</pre>
          <el-button @click="copyCodes">{{ T('CopyCodes') }}</el-button>
        </template>
      </el-form>
      <template #footer>
        <template v-if="dialog.step === 'recovery'">
          <el-button type="primary" @click="dialog.visible = false">{{ T('RecoverySaved') }}</el-button>
        </template>
        <template v-else>
          <el-button @click="dialog.visible = false">{{ T('Cancel') }}</el-button>
          <el-button type="primary" :loading="dialog.busy" @click="submitDialog">{{ T('Confirm') }}</el-button>
        </template>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import QRCode from 'qrcode'
  import { T } from '@/utils/i18n'
  import { handleClipboard } from '@/utils/clipboard'
  import { sessionList, sessionRevoke, tfaDisable, tfaEnable, tfaSetup, tfaStatus } from '@/api/security'

  const tfaLoading = ref(true)
  const sessionsLoading = ref(true)
  const tfa = reactive({ enabled: false, recovery_left: 0 })
  const sessions = ref([])
  const dialog = reactive({ visible: false, step: 'password', busy: false, password: '', code: '', secret: '', qr: '', recovery: [] })

  const fetchTfa = async () => {
    const res = await tfaStatus().catch(_ => false)
    if (res) {
      tfa.enabled = res.data.enabled
      tfa.recovery_left = res.data.recovery_left
    }
    tfaLoading.value = false
  }
  const fetchSessions = async () => {
    const res = await sessionList().catch(_ => false)
    if (res) {
      sessions.value = res.data.list
    }
    sessionsLoading.value = false
  }
  onMounted(() => {
    fetchTfa()
    fetchSessions()
  })

  const clientName = (row) => {
    const names = { webadmin: 'ClientWebAdmin', webclient: 'ClientWebClient', app: 'ClientApp' }
    const name = names[row.client] ? T(names[row.client]) : T('UnknownClient')
    return row.platform ? `${name} (${row.platform})` : name
  }
  const formatTime = (seconds) => new Date(seconds * 1000).toLocaleString()

  const openDialog = (step) => {
    Object.assign(dialog, { visible: true, step, busy: false, password: '', code: '', secret: '', qr: '', recovery: [] })
  }

  const submitDialog = async () => {
    dialog.busy = true
    if (dialog.step === 'password') {
      const res = await tfaSetup(dialog.password).catch(_ => false)
      if (res) {
        dialog.secret = res.data.secret
        dialog.qr = await QRCode.toDataURL(res.data.uri, { margin: 2, width: 220 })
        dialog.step = 'scan'
      }
    } else if (dialog.step === 'scan') {
      const res = await tfaEnable(dialog.code).catch(_ => false)
      if (res) {
        dialog.recovery = res.data.recovery_codes
        dialog.step = 'recovery'
        await fetchTfa()
      }
    } else if (dialog.step === 'disable') {
      const res = await tfaDisable(dialog.password, dialog.code).catch(_ => false)
      if (res) {
        ElMessage.success(T('OperationSuccess'))
        dialog.visible = false
        await fetchTfa()
      }
    }
    dialog.busy = false
  }

  const copyCodes = (event) => handleClipboard(dialog.recovery.join('\n'), event)

  const revoke = async (id) => {
    const ok = await ElMessageBox.confirm(T('Confirm?', { param: T(id ? 'SignOut' : 'SignOutOthers') }), {
      confirmButtonText: T('Confirm'),
      cancelButtonText: T('Cancel'),
      type: 'warning',
    }).catch(_ => false)
    if (!ok) {
      return
    }
    const res = await sessionRevoke(id).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      await fetchSessions()
    }
  }
</script>

<style scoped lang="scss">
.field-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.tfa-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.qr {
  display: block;
  margin: 0 auto 12px;
  max-width: 100%;
}
.codes {
  font-size: 16px;
  text-align: center;
}
</style>
