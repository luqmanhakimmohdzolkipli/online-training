import path from 'node:path'
import sharp from 'sharp'
import { unzipSync, zipSync } from 'fflate'
import {
  PDFDocument,
  PDFName,
  PDFRawStream,
} from 'pdf-lib'

/**
 * screen  — lossy: shrink images for on-screen LMS (smaller files; fine on monitor, worse if print/zoom)
 * lossless — keep image pixels; only structural / re-pack savings (smaller win, no quality drop)
 * off     — store original bytes
 */
export type CompressMode = 'off' | 'screen' | 'lossless'

export type CompressResult = {
  buffer: Buffer
  originalSize: number
  finalSize: number
  mode: CompressMode
  changed: boolean
}

export function getCompressMode(): CompressMode {
  const raw = (process.env.FILE_COMPRESS_MODE ?? 'screen').trim().toLowerCase()
  if (raw === 'off' || raw === 'screen' || raw === 'lossless') return raw
  throw new Error('FILE_COMPRESS_MODE must be "off", "screen", or "lossless"')
}

function screenJpegQuality(): number {
  const n = Number(process.env.FILE_COMPRESS_JPEG_QUALITY ?? 82)
  if (!Number.isFinite(n) || n < 40 || n > 95) return 82
  return Math.round(n)
}

function screenMaxEdge(): number {
  const n = Number(process.env.FILE_COMPRESS_MAX_EDGE ?? 1920)
  if (!Number.isFinite(n) || n < 640 || n > 4096) return 1920
  return Math.round(n)
}

function filterName(filter: unknown): string | null {
  if (!filter) return null
  if (filter instanceof PDFName) return filter.decodeText()
  if (typeof filter === 'object' && filter !== null && 'asArray' in filter) {
    const arr = (filter as { asArray: () => unknown[] }).asArray()
    const first = arr[0]
    if (first instanceof PDFName) return first.decodeText()
  }
  return null
}

async function recompressRaster(
  raw: Buffer,
  opts: { mode: CompressMode; ext: string; quality: number; maxEdge: number },
): Promise<Buffer | null> {
  if (opts.mode === 'lossless') {
    if (opts.ext === '.png') {
      const out = await sharp(raw, { failOn: 'none' }).png({ compressionLevel: 9 }).toBuffer()
      return out.length < raw.length ? out : null
    }
    if (opts.ext === '.webp') {
      const out = await sharp(raw, { failOn: 'none' }).webp({ lossless: true }).toBuffer()
      return out.length < raw.length ? out : null
    }
    return null
  }

  // screen: only rewrite formats we can keep under the same extension
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(opts.ext)) return null

  const meta = await sharp(raw, { failOn: 'none' }).metadata()
  const w = meta.width ?? 0
  const h = meta.height ?? 0
  let img = sharp(raw, { failOn: 'none' }).rotate()
  if (w > opts.maxEdge || h > opts.maxEdge) {
    img = img.resize({
      width: w >= h ? opts.maxEdge : undefined,
      height: h > w ? opts.maxEdge : undefined,
      fit: 'inside',
      withoutEnlargement: true,
    })
  }

  let out: Buffer
  if (opts.ext === '.png') {
    out = await img.png({ compressionLevel: 9, quality: 80 }).toBuffer()
  } else if (opts.ext === '.webp') {
    out = await img.webp({ quality: opts.quality }).toBuffer()
  } else {
    out = await img.jpeg({ quality: opts.quality, mozjpeg: true }).toBuffer()
  }

  return out.length < raw.length ? out : null
}

async function compressPdf(input: Buffer, mode: CompressMode): Promise<Buffer> {
  const doc = await PDFDocument.load(input, { ignoreEncryption: true, updateMetadata: false })

  if (mode === 'screen') {
    const quality = screenJpegQuality()
    const maxEdge = screenMaxEdge()

    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (!(obj instanceof PDFRawStream)) continue
      const dict = obj.dict
      const filter = filterName(dict.lookup(PDFName.of('Filter')))
      if (filter !== 'DCTDecode') continue

      // DCTDecode payload is already JPEG bytes — pdf-lib cannot "decode" it further
      const jpegBytes = obj.getContents()
      if (!jpegBytes?.length || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) continue

      try {
        const meta = await sharp(Buffer.from(jpegBytes), { failOn: 'none' }).metadata()
        const w = meta.width ?? 0
        const h = meta.height ?? 0

        let img = sharp(Buffer.from(jpegBytes), { failOn: 'none' }).rotate()
        const willResize = w > maxEdge || h > maxEdge
        if (willResize) {
          img = img.resize({
            width: w >= h ? maxEdge : undefined,
            height: h > w ? maxEdge : undefined,
            fit: 'inside',
            withoutEnlargement: true,
          })
        }

        const out = await img.jpeg({ quality, mozjpeg: true }).toBuffer()
        if (out.length >= jpegBytes.length * 0.98) continue

        const outMeta = await sharp(out, { failOn: 'none' }).metadata()
        const newW = outMeta.width ?? w
        const newH = outMeta.height ?? h

        dict.set(PDFName.of('Length'), doc.context.obj(out.length))
        dict.delete(PDFName.of('DecodeParms'))
        if (willResize) {
          dict.set(PDFName.of('Width'), doc.context.obj(newW))
          dict.set(PDFName.of('Height'), doc.context.obj(newH))
        }
        ;(obj as { contents: Uint8Array }).contents = out
      } catch {
        // Keep original image stream if sharp cannot process it
      }
    }
  }

  doc.setTitle('')
  doc.setAuthor('')
  doc.setSubject('')
  doc.setKeywords([])
  doc.setProducer('')
  doc.setCreator('')

  const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false })
  return Buffer.from(saved)
}

async function compressPptx(input: Buffer, mode: CompressMode): Promise<Buffer> {
  const quality = screenJpegQuality()
  const maxEdge = screenMaxEdge()
  const files = unzipSync(new Uint8Array(input))
  let touched = false

  for (const name of Object.keys(files)) {
    const norm = name.replace(/\\/g, '/')
    if (!norm.startsWith('ppt/media/')) continue
    const ext = path.extname(norm).toLowerCase()
    if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue

    const raw = Buffer.from(files[name])
    const out = await recompressRaster(raw, { mode, ext, quality, maxEdge })
    if (out) {
      files[name] = new Uint8Array(out)
      touched = true
    }
  }

  const packed = zipSync(files, { level: mode === 'lossless' ? 9 : 6 })
  const outBuf = Buffer.from(packed)
  if (!touched && outBuf.length >= input.length) return input
  return outBuf
}

/**
 * Compress training material bytes. Legacy .ppt (OLE) is left unchanged.
 * If compression fails or grows the file, returns the original buffer.
 */
export async function compressTrainingFile(
  input: Buffer,
  originalName: string,
  mode: CompressMode = getCompressMode(),
): Promise<CompressResult> {
  const originalSize = input.length
  if (mode === 'off') {
    return { buffer: input, originalSize, finalSize: originalSize, mode, changed: false }
  }

  const ext = path.extname(originalName).toLowerCase()
  try {
    let out: Buffer
    if (ext === '.pdf') {
      out = await compressPdf(input, mode)
    } else if (ext === '.pptx') {
      out = await compressPptx(input, mode)
    } else {
      return { buffer: input, originalSize, finalSize: originalSize, mode, changed: false }
    }

    if (out.length >= originalSize) {
      return { buffer: input, originalSize, finalSize: originalSize, mode, changed: false }
    }
    return { buffer: out, originalSize, finalSize: out.length, mode, changed: true }
  } catch {
    return { buffer: input, originalSize, finalSize: originalSize, mode, changed: false }
  }
}
