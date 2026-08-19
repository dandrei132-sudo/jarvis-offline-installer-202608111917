/**
 * Generates the PWA icon set as PNGs from a single SVG source.
 * No external dependencies: the SVG is rasterised by hand into a minimal PNG
 * encoder so the build works fully offline.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BRAND = [200, 16, 46]
const WHITE = [255, 255, 255]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuf, data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

function png(size, pixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8      // bit depth
  ihdr[9] = 6      // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size)
  let o = 0
  for (let y = 0; y < size; y++) {
    raw[o++] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixels(x, y)
      raw[o++] = r; raw[o++] = g; raw[o++] = b; raw[o++] = a
    }
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

/** Draws "RB" in white on the brand-red rounded square. */
function makeIcon(size, maskable) {
  const pad = maskable ? Math.round(size * 0.14) : 0
  const inner = size - pad * 2
  const radius = maskable ? inner / 2 : size * 0.18

  // 5x7 bitmap font for R and B.
  const R = ['11110','10001','10001','11110','10100','10010','10001']
  const B = ['11110','10001','10001','11110','10001','10001','11110']

  const glyphH = Math.round(inner * 0.34)
  const cell = Math.max(1, Math.round(glyphH / 7))
  const gw = cell * 5
  const gap = cell
  const totalW = gw * 2 + gap
  const startX = pad + Math.round((inner - totalW) / 2)
  const startY = pad + Math.round((inner - cell * 7) / 2)

  return png(size, (x, y) => {
    const lx = x - pad
    const ly = y - pad
    if (lx < 0 || ly < 0 || lx >= inner || ly >= inner) return [0, 0, 0, 0]

    // Rounded-corner test.
    const cx = Math.min(lx, inner - 1 - lx)
    const cy = Math.min(ly, inner - 1 - ly)
    if (cx < radius && cy < radius) {
      const dx = radius - cx
      const dy = radius - cy
      if (dx * dx + dy * dy > radius * radius) return [0, 0, 0, 0]
    }

    // Glyphs.
    for (let g = 0; g < 2; g++) {
      const grid = g === 0 ? R : B
      const gx = startX + g * (gw + gap)
      const col = Math.floor((x - gx) / cell)
      const row = Math.floor((y - startY) / cell)
      if (col >= 0 && col < 5 && row >= 0 && row < 7 && grid[row][col] === '1') {
        return [...WHITE, 255]
      }
    }
    return [...BRAND, 255]
  })
}

mkdirSync('public', { recursive: true })
writeFileSync('public/pwa-192x192.png', makeIcon(192, false))
writeFileSync('public/pwa-512x512.png', makeIcon(512, false))
writeFileSync('public/maskable-512x512.png', makeIcon(512, true))
writeFileSync('public/apple-touch-icon.png', makeIcon(180, false))

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#c8102e"/>
  <text x="32" y="42" font-family="Helvetica,Arial,sans-serif" font-size="26" font-weight="bold"
        fill="#fff" text-anchor="middle">RB</text>
</svg>
`
writeFileSync('public/favicon.svg', favicon)
console.log('Icons generated in public/')
