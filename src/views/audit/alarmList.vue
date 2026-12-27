<template>
  <div>
    <el-card class="list-query" shadow="hover">
      <el-form inline label-width="80px">
        <el-form-item :label="T('Source')">
          <el-select v-model="query.source" clearable style="width: 180px">
            <el-option value="device" :label="T('FromDevices')"/>
            <el-option value="server" :label="T('FromConsole')"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="T('Peer')">
          <el-input v-model="query.peer_id" clearable/>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="reload">{{ T('Filter') }}</el-button>
          <el-button type="danger" :disabled="!selected.length" @click="remove">{{ T('BatchDelete') }}</el-button>
          <el-button type="success" @click="toExport">{{ T('Export') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="list-body" shadow="hover">
      <el-table :data="list" v-loading="loading" border @selection-change="(v) => selected = v">
        <el-table-column type="selection" align="center" width="50"/>
        <el-table-column prop="created_at" :label="T('CreatedAt')" min-width="160"/>
        <el-table-column :label="T('Type')" min-width="220">
          <template #default="{ row }">{{ T('Alarm_' + row.typ) }}</template>
        </el-table-column>
        <el-table-column prop="peer_id" :label="T('Peer')" min-width="120"/>
        <el-table-column prop="ip" label="IP" min-width="130"/>
        <el-table-column prop="info" :label="T('Details')" min-width="220" show-overflow-tooltip/>
      </el-table>
    </el-card>
    <el-card class="list-page" shadow="hover">
      <el-pagination background layout="prev, pager, next, sizes, jumper" :page-sizes="[10,20,50,100]"
                     v-model:page-size="query.page_size" v-model:current-page="query.page" :total="total"/>
    </el-card>
  </div>
</template>

<script setup>
  import { onActivated, onMounted, reactive, ref, watch } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { T } from '@/utils/i18n'
  import { downBlob, jsonToCsv } from '@/utils/file'
  import { alarmDelete, alarmList } from '@/api/insight'

  const query = reactive({ page: 1, page_size: 10, source: '', peer_id: '' })
  const list = ref([])
  const total = ref(0)
  const loading = ref(false)
  const selected = ref([])

  const load = async () => {
    loading.value = true
    const res = await alarmList(query).catch(_ => false)
    loading.value = false
    if (res) {
      list.value = res.data.list
      total.value = res.data.total
    }
  }
  const reload = () => query.page === 1 ? load() : (query.page = 1)
  onMounted(load)
  onActivated(load)
  watch(() => query.page, load)
  watch(() => query.page_size, reload)

  const remove = async () => {
    const ok = await ElMessageBox.confirm(T('Confirm?', { param: T('BatchDelete') }), {
      confirmButtonText: T('Confirm'), cancelButtonText: T('Cancel'), type: 'warning',
    }).catch(_ => false)
    if (ok && await alarmDelete(selected.value.map(r => r.id)).catch(_ => false)) {
      ElMessage.success(T('OperationSuccess'))
      load()
    }
  }
  const toExport = async () => {
    const res = await alarmList({ ...query, page: 1, page_size: 100000 }).catch(_ => false)
    if (res) {
      downBlob(jsonToCsv(res.data.list), 'alarms.csv')
    }
  }
</script>
