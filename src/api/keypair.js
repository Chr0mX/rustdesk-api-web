import request from '@/utils/request'

export function getSkKey () {
  return request({
    url: '/keypair',
    method: 'get',
  })
}

export function resetSkKey () {
  return request({
    url: '/keypair',
    method: 'post',
  })
}

export function updateSkKey (priKey) {
  return request({
    url: '/keypair',
    method: 'put',
    // The server reads a JSON string; a bare string would be sent as it is.
    data: JSON.stringify(priKey),
  })
}
