import request from '@/utils/request'

const get = (url, params) => request({ url, params })
const post = (url, data) => request({ url, method: 'post', data })

export const overview = () => get('/overview')
export const alarmList = (params) => get('/audit_alarm/list', params)
export const alarmDelete = (ids) => post('/audit_alarm/batchDelete', { ids })
export const disconnect = (id) => post('/audit_conn/disconnect', { id })
export const getPolicy = () => get('/config/policy')
export const savePolicy = (options) => post('/config/policy', { options })
export const getAlerts = () => get('/config/alerts')
export const saveAlerts = (settings) => post('/config/alerts', settings)
export const testAlerts = (settings) => post('/config/alerts/test', settings)
export const getRetention = () => get('/config/retention')
export const saveRetention = (days) => post('/config/retention', { days })
export const tokenList = () => get('/api_token/list')
export const tokenCreate = (name, days) => post('/api_token/create', { name, days })
export const tokenDelete = (id) => post('/api_token/delete', { id })
export const getLayouts = () => get('/config/alert_layouts')
export const saveLayout = (event, layout) => post('/config/alert_layouts', { event, layout })
export const resetLayout = (event) => post('/config/alert_layouts/reset', { event })
export const testLayout = (event, layout) => post('/config/alert_layouts/test', { event, layout })
// The preview runs while someone types, so its errors are shown in place.
export const previewLayout = (event, layout) =>
  request({ url: '/config/alert_layouts/preview', method: 'post', data: { event, layout }, silentError: true })
