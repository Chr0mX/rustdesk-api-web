<template>
  <div class="layout-page" v-loading="isLoading">
    <el-card shadow="hover">
      <div class="toolbar">
        <el-select v-model="event" class="event" :aria-label="T('AlertType')">
          <el-option v-for="e in events" :key="e" :value="e" :label="T('Event_' + e)"/>
        </el-select>
        <el-button type="primary" :disabled="!dirty" @click="handleSubmit">{{ T('Save') }}</el-button>
        <el-button :loading="testing" @click="handleTest">{{ T('SendTest') }}</el-button>
        <el-button @click="handleReset">{{ T('ResetToDefault') }}</el-button>
        <el-tag v-if="dirty" type="warning">{{ T('NotSaved') }}</el-tag>
      </div>
    </el-card>

    <el-row v-if="layout" :gutter="16">
      <el-col :xs="24" :lg="14">
        <el-card shadow="hover">
          <el-form label-position="top">
            <el-form-item v-for="t in texts" :key="t.key" :label="T(t.label)">
              <div class="with-insert">
                <el-input v-model="layout[t.key]" :maxlength="t.max" :type="t.type" :autosize="{ minRows: 1, maxRows: 4 }"
                          @focus="(e) => focused = { target: layout, key: t.key, el: e.target }"/>
                <el-dropdown trigger="click" :max-height="320" @command="(name) => insert(layout, t.key, name)">
                  <el-button>{{ T('Insert') }}</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item v-for="d in details[event]" :key="d" :command="d">
                        <code>{{ '{' + d + '}' }}</code><span class="detail-name">{{ T('Detail_' + d) }}</span>
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </el-form-item>
            <div class="row">
              <el-form-item :label="T('Colour')">
                <el-color-picker v-model="layout.colour" :predefine="colours"/>
              </el-form-item>
              <el-form-item :label="T('SenderName')" class="grow">
                <el-input v-model="layout.sender" maxlength="80" :placeholder="T('SenderHint')"/>
              </el-form-item>
              <el-form-item v-if="flags.includes(event)" :label="T('AmberWhenNew')">
                <el-switch v-model="layout.flag_new"/>
              </el-form-item>
            </div>
          </el-form>
        </el-card>

        <el-card shadow="hover">
          <template #header>{{ T('Fields') }}</template>
          <p class="field-hint">{{ T('FieldsTip') }}</p>
          <div v-for="(f, i) in layout.fields" :key="f.k" class="field">
            <div class="with-insert">
              <el-input v-model="f.label" maxlength="100" class="label" :placeholder="T('Label')"
                        @focus="(e) => focused = { target: f, key: 'label', el: e.target }"/>
              <el-input v-model="f.value" maxlength="400" type="textarea" :autosize="{ minRows: 1, maxRows: 4 }"
                        :placeholder="T('Value')" class="value"
                        @focus="(e) => focused = { target: f, key: 'value', el: e.target }"/>
              <el-dropdown trigger="click" :max-height="320" @command="(name) => insert(f, 'value', name)">
                <el-button>{{ T('Insert') }}</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-for="d in details[event]" :key="d" :command="d">
                      <code>{{ '{' + d + '}' }}</code><span class="detail-name">{{ T('Detail_' + d) }}</span>
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="field-options">
              <el-checkbox v-model="f.inline">{{ T('SideBySide') }}</el-checkbox>
              <el-checkbox v-model="f.copy">{{ T('TapToCopy') }}</el-checkbox>
              <span class="spacer"></span>
              <el-button size="small" :disabled="i === 0" :title="T('MoveUp')" :aria-label="T('MoveUp')" @click="move(i, -1)">↑</el-button>
              <el-button size="small" :disabled="i === layout.fields.length - 1" :title="T('MoveDown')" :aria-label="T('MoveDown')" @click="move(i, 1)">↓</el-button>
              <el-button size="small" type="danger" plain @click="layout.fields.splice(i, 1)">{{ T('Delete') }}</el-button>
            </div>
          </div>
          <el-button :disabled="layout.fields.length >= 20" @click="addField">{{ T('AddField') }}</el-button>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="10">
        <el-card shadow="hover" class="preview-card">
          <template #header>{{ T('Preview') }}</template>
          <el-alert v-if="previewError" type="error" :closable="false" :title="previewError"/>
          <div v-else-if="preview" class="embed" :style="{ borderLeftColor: hex(preview.colour) }">
            <div class="embed-title" :class="{ linked: preview.link }"><Spans :list="preview.title"/></div>
            <div v-if="preview.summary" class="embed-text"><Spans :list="preview.summary"/></div>
            <div class="embed-fields">
              <div v-for="(f, i) in preview.fields || []" :key="i" :class="{ wide: !f.inline }">
                <div class="embed-name"><Spans :list="f.name"/></div>
                <div class="embed-text"><Spans :list="f.value"/></div>
              </div>
            </div>
            <div class="embed-footer">
              <Spans :list="preview.footer"/><span v-if="preview.footer"> · </span>{{ new Date(preview.at).toLocaleString() }}
            </div>
          </div>
          <p class="field-hint">{{ T('PreviewTip') }}</p>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
  import { computed, h, onMounted, ref, watch } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { T } from '@/utils/i18n'
  import { getLayouts, previewLayout, resetLayout, saveLayout, testLayout } from '@/api/insight'

  const texts = [
    { key: 'title', label: 'Title', max: 200, type: 'text' },
    { key: 'summary', label: 'Summary', max: 1000, type: 'textarea' },
    { key: 'footer', label: 'Footer', max: 200, type: 'text' },
  ]
  const colours = ['#32CF41', '#E93F3F', '#D97706', '#2563EB']
  const flags = ['connection_started', 'new_signin']

  const isLoading = ref(true)
  const testing = ref(false)
  const events = ref([])
  const details = ref({})
  const defaults = ref({})
  const event = ref('connection_started')
  // Edits are kept per alert type, so looking at another does not lose them.
  const drafts = ref({})
  const saved = ref({})
  const layout = computed(() => drafts.value[event.value])
  const dirty = computed(() => !!layout.value && JSON.stringify(layout.value) !== saved.value[event.value])

  let keys = 0
  const editable = (l) => ({ ...l, fields: (l.fields || []).map(f => ({ ...f, k: ++keys })) })
  const adopt = (name, l) => {
    drafts.value[name] = editable(l)
    saved.value[name] = JSON.stringify(drafts.value[name])
  }

  const load = async (only) => {
    const res = await getLayouts().catch(_ => false)
    if (res) {
      events.value = res.data.events
      details.value = res.data.details
      defaults.value = res.data.defaults
      ;(only ? [only] : res.data.events).forEach(name => adopt(name, res.data.layouts[name]))
    }
    isLoading.value = false
  }
  onMounted(() => load())

  const preview = ref(null)
  const previewError = ref('')
  let timer
  let asked = 0
  watch(() => [event.value, JSON.stringify(layout.value)], () => {
    if (!layout.value) {
      return
    }
    if (!layout.value.colour) {
      layout.value.colour = defaults.value[event.value].colour
    }
    clearTimeout(timer)
    timer = setTimeout(async () => {
      const n = ++asked
      const res = await previewLayout(event.value, layout.value).catch(e => e)
      if (n !== asked) {
        return
      }
      previewError.value = res.code === 0 ? '' : res.message
      preview.value = res.code === 0 ? res.data : null
    }, 300)
  })

  // Put a detail where the cursor last was in that box, or at its end.
  const focused = ref(null)
  const insert = (target, key, name) => {
    const at = focused.value
    const text = target[key] || ''
    const here = at && at.target === target && at.key === key
    const start = here ? at.el.selectionStart : text.length
    const end = here ? at.el.selectionEnd : text.length
    target[key] = text.slice(0, start) + `{${name}}` + text.slice(end)
  }

  const move = (i, step) => {
    const fields = layout.value.fields
    const [f] = fields.splice(i, 1)
    fields.splice(i + step, 0, f)
  }
  const addField = () => layout.value.fields.push({ label: '', value: '', inline: false, copy: false, k: ++keys })

  const handleSubmit = async () => {
    const name = event.value
    if (await saveLayout(name, layout.value).catch(_ => false)) {
      saved.value[name] = JSON.stringify(drafts.value[name])
      ElMessage.success(T('SaveSuccess'))
    }
  }
  const handleReset = async () => {
    const name = event.value
    const ok = await ElMessageBox.confirm(T('ResetLayoutConfirm'), {
      confirmButtonText: T('Confirm'), cancelButtonText: T('Cancel'), type: 'warning',
    }).catch(_ => false)
    if (ok && await resetLayout(name).catch(_ => false)) {
      await load(name)
      ElMessage.success(T('OperationSuccess'))
    }
  }
  const handleTest = async () => {
    testing.value = true
    const res = await testLayout(event.value, layout.value).catch(_ => false)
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

  const hex = (n) => '#' + n.toString(16).padStart(6, '0')
  // Draws pieces of text as Discord would. Nothing is read as HTML.
  const Spans = (props) => (props.list || []).map(s => {
    let node = s.text
    if (s.code) {
      node = h('code', node)
    } else if (s.url) {
      node = h('span', { class: 'link' }, node)
    }
    return s.bold ? h('b', [node]) : node
  })
  Spans.props = ['list']
</script>

<style scoped lang="scss">
.layout-page .el-card {
  margin-bottom: 16px;
}
.toolbar, .row, .with-insert, .field-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.toolbar .el-button {
  margin-left: 0;
}
.event {
  width: min(320px, 100%);
}
.row {
  align-items: flex-start;
  gap: 16px;
}
.grow {
  flex: 1;
  min-width: 200px;
}
.with-insert {
  width: 100%;
  flex-wrap: nowrap;
  align-items: flex-start;
}
.field {
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
  &:last-of-type {
    margin-bottom: 12px;
  }
}
.label {
  width: 190px;
  flex: none;
}
.value {
  flex: 1;
  min-width: 0;
}
.field-options .el-button {
  margin-left: 0;
}
.spacer {
  flex: 1;
}
.detail-name {
  margin-left: 8px;
  color: var(--el-text-color-secondary);
}
.field-hint {
  margin: 8px 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.preview-card {
  position: sticky;
  top: 8px;
}
// Discord's dark card, whatever the console's theme.
.embed {
  background: #2b2d31;
  color: #dbdee1;
  border-left: 4px solid;
  border-radius: 4px;
  padding: 12px 16px;
  font-size: 14px;
  line-height: 1.4;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  :deep(code) {
    background: #1e1f22;
    border-radius: 3px;
    padding: 1px 4px;
  }
  :deep(.link) {
    color: #00a8fc;
  }
}
.embed-title {
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 8px;
  color: #f2f3f5;
  &.linked {
    color: #00a8fc;
  }
}
.embed-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
  .wide {
    grid-column: 1 / -1;
  }
}
.embed-name {
  font-weight: 600;
  color: #f2f3f5;
}
.embed-footer {
  margin-top: 12px;
  font-size: 12px;
  color: #949ba4;
}

@media (max-width: 768px) {
  .with-insert {
    flex-wrap: wrap;
  }
  .label {
    width: 100%;
  }
  .embed-fields {
    grid-template-columns: minmax(0, 1fr);
  }
  .preview-card {
    position: static;
  }
}
</style>
