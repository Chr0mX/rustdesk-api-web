<template>
  <div>
    <el-alert type="info" :closable="false" show-icon style="margin-bottom: 16px;">
      <template #title>{{ T('ApiTokenTip') }}</template>
    </el-alert>
    <el-card shadow="hover" style="margin-bottom: 16px;">
      <el-form inline label-width="80px" @submit.prevent="create">
        <el-form-item :label="T('Name')"><el-input v-model="form.name" maxlength="64"/></el-form-item>
        <el-form-item :label="T('ValidDays')">
          <el-input-number v-model="form.days" :min="0" :max="3650"/>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :disabled="!form.name.trim()" @click="create">{{ T('Create') }}</el-button>
        </el-form-item>
      </el-form>
      <template v-if="created">
        <p class="field-hint">{{ T('TokenOnce') }}</p>
        <el-input :model-value="created" readonly>
          <template #append><el-button @click="copy">{{ T('CopyCodes') }}</el-button></template>
        </el-input>
      </template>
    </el-card>
    <el-card shadow="hover">
      <el-table :data="list" v-loading="loading" border>
        <el-table-column prop="name" :label="T('Name')" min-width="140"/>
        <el-table-column prop="prefix" :label="T('TokenStart')" min-width="120"/>
        <el-table-column :label="T('ExpiresAt')" min-width="160">
          <template #default="{ row }">{{ row.expires_at ? formatTime(row.expires_at) : T('Never') }}</template>
        </el-table-column>
        <el-table-column :label="T('LastUsed')" min-width="160">
          <template #default="{ row }">{{ row.last_used_at ? formatTime(row.last_used_at) : '-' }}</template>
        </el-table-column>
        <el-table-column :label="T('Actions')" width="120" align="center">
          <template #default="{ row }">
            <el-button type="danger" @click="revoke(row)">{{ T('Delete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { T } from '@/utils/i18n'
  import { handleClipboard } from '@/utils/clipboard'
  import { tokenCreate, tokenDelete, tokenList } from '@/api/insight'

  const form = reactive({ name: '', days: 90 })
  const list = ref([])
  const loading = ref(true)
  const created = ref('')

  const load = async () => {
    const res = await tokenList().catch(_ => false)
    loading.value = false
    if (res) {
      list.value = res.data.list
    }
  }
  onMounted(load)

  const create = async () => {
    const res = await tokenCreate(form.name, form.days || 0).catch(_ => false)
    if (res) {
      created.value = res.data.token
      form.name = ''
      load()
    }
  }
  const revoke = async (row) => {
    const ok = await ElMessageBox.confirm(T('Confirm?', { param: T('Delete') }), {
      confirmButtonText: T('Confirm'), cancelButtonText: T('Cancel'), type: 'warning',
    }).catch(_ => false)
    if (ok && await tokenDelete(row.id).catch(_ => false)) {
      ElMessage.success(T('OperationSuccess'))
      load()
    }
  }
  const copy = (event) => handleClipboard(created.value, event)
  const formatTime = (seconds) => new Date(seconds * 1000).toLocaleString()
</script>

<style scoped>
.field-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
