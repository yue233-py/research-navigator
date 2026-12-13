export function getIconKey(url) {
  if (!url) return ''

  try {
    const { host } = new URL(url)
    return host
      .toLowerCase()
      .replace(/^www\./, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
  } catch {
    return ''
  }
}

export function isRemoteUrl(value) {
  return /^https?:\/\//i.test(value || '')
}
