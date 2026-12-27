// The formats the RustDesk app reads its server settings from.

// Base64url without padding, then reversed: what "Import server config" and the
// app's installer file name both accept.
export function configString ({ host, relay, api, key }) {
  const bytes = new TextEncoder().encode(JSON.stringify({ host, relay, api, key }))
  const b64 = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  return [...b64].reverse().join('')
}

// What the phone app expects to find in a QR code.
export const qrPayload = (config) => 'config=' + configString(config)

// A Windows installer with this name configures itself. The app splits the name
// on "--", so fall back to the short form if the config contains that, or would
// make the name too long for Windows (255 characters, less room for " (1)").
// The short form carries only the server and key: a web address cannot appear in
// a file name.
export function installerName (config) {
  const s = configString(config)
  const name = `rustdesk--${s}--.exe`
  if (!s.includes('--') && name.length <= 245) {
    return name
  }
  return `rustdesk-host=${config.host},key=${config.key},.exe`
}
