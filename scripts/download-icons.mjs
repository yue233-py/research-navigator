import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { navigationData } from '../src/data/navigationData.js'
import { headerNavItems } from '../src/data/headerNavItems.js'
import { getIconKey, isRemoteUrl } from '../src/utils/iconKey.js'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const iconsDir = join(rootDir, 'public', 'assets', 'icons')
const manifestPath = join(rootDir, 'src', 'data', 'iconManifest.json')

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.ico', '.svg'])
const REQUEST_TIMEOUT_MS = 12000

function extensionFromContentType(contentType = '') {
  const type = contentType.split(';')[0].trim().toLowerCase()
  const map = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
    'image/x-icon': '.ico',
    'image/vnd.microsoft.icon': '.ico',
    'image/svg+xml': '.svg'
  }
  return map[type] || ''
}

function extensionFromUrl(url) {
  try {
    const pathname = new URL(url).pathname.toLowerCase()
    const ext = extname(pathname)
    return IMAGE_EXTENSIONS.has(ext) ? ext : ''
  } catch {
    return ''
  }
}

function getHostname(url) {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

function getOrigin(url) {
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

function uniq(values) {
  return [...new Set(values.filter(Boolean))]
}

function escapeSvgText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function getDownloadCandidates(item) {
  const hostname = getHostname(item.url)
  const origin = getOrigin(item.url)

  return uniq([
    isRemoteUrl(item.icon) ? item.icon : '',
    isRemoteUrl(item.faviconUrl) ? item.faviconUrl : '',
    hostname ? `https://www.google.com/s2/favicons?domain=${hostname}&sz=128` : '',
    hostname ? `https://icon.horse/icon/${hostname}` : '',
    origin ? `${origin}/favicon.ico` : ''
  ])
}

function flattenTools() {
  const tools = navigationData.flatMap((section) => section.tools || [])
  return [...tools, ...headerNavItems]
}

async function fetchWithTimeout(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 research-navigator icon downloader'
      }
    })
  } finally {
    clearTimeout(timeout)
  }
}

async function downloadIcon(item) {
  const key = getIconKey(item.url)
  if (!key) return null

  for (const sourceUrl of getDownloadCandidates(item)) {
    try {
      const response = await fetchWithTimeout(sourceUrl)
      if (!response.ok) continue

      const contentType = response.headers.get('content-type') || ''
      const bytes = new Uint8Array(await response.arrayBuffer())
      const looksLikeImage = contentType.startsWith('image/') || bytes.length > 100
      if (!looksLikeImage) continue

      const extension = extensionFromContentType(contentType) || extensionFromUrl(sourceUrl) || '.png'
      const fileName = `${key}${extension}`
      await writeFile(join(iconsDir, fileName), bytes)
      return `/assets/icons/${fileName}`
    } catch (error) {
      console.warn(`skip ${item.name}: ${sourceUrl} (${error.message})`)
    }
  }

  const fallbackName = `${key}.svg`
  const fallbackText = (item.icon && !isRemoteUrl(item.icon) ? item.icon : item.name?.slice(0, 1)) || '?'
  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#f8fafc"/><text x="64" y="75" text-anchor="middle" font-family="Arial, sans-serif" font-size="48">${escapeSvgText(fallbackText)}</text></svg>`
  await writeFile(join(iconsDir, fallbackName), fallbackSvg, 'utf8')
  return `/assets/icons/${fallbackName}`
}

async function main() {
  await mkdir(iconsDir, { recursive: true })

  const manifest = {}
  const entriesByKey = new Map()

  for (const item of flattenTools()) {
    const key = getIconKey(item.url)
    if (key && !entriesByKey.has(key)) {
      entriesByKey.set(key, item)
    }
  }

  for (const [key, item] of entriesByKey) {
    const localPath = await downloadIcon(item)
    if (localPath) {
      manifest[key] = localPath
      console.log(`${key} -> ${localPath}`)
    }
  }

  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  console.log(`wrote ${Object.keys(manifest).length} icon entries`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
