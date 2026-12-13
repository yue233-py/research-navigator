import iconManifest from '../data/iconManifest.json'
import { getIconKey, isRemoteUrl } from './iconKey'

export { getIconKey, isRemoteUrl }

export function getLocalIconUrl(url) {
  const key = getIconKey(url)
  return key ? iconManifest[key] || '' : ''
}
