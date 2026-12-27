import request from '@/utils/request'

export function tfaStatus () {
  return request({ url: '/my/tfa', method: 'get' })
}

export function tfaSetup (password) {
  return request({ url: '/my/tfa/setup', method: 'post', data: { password } })
}

export function tfaEnable (code) {
  return request({ url: '/my/tfa/enable', method: 'post', data: { code } })
}

export function tfaDisable (password, code) {
  return request({ url: '/my/tfa/disable', method: 'post', data: { password, code } })
}

export function sessionList () {
  return request({ url: '/my/session/list', method: 'get' })
}

// id 0 signs out every other session.
export function sessionRevoke (id) {
  return request({ url: '/my/session/revoke', method: 'post', data: { id } })
}
