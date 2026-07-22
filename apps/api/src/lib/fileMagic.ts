import fs from 'node:fs'
import path from 'node:path'

/** Reject uploads whose bytes do not match declared PDF/PPT/PPTX type. */
export function assertTrainingFileMagicFromBuffer(buf: Buffer, originalName: string) {
  const ext = path.extname(originalName).toLowerCase()

  if (ext === '.pdf') {
    if (buf.toString('utf8', 0, 4) !== '%PDF') {
      throw new Error('File content is not a valid PDF')
    }
    return
  }

  if (ext === '.pptx') {
    // ZIP container (OOXML)
    if (buf[0] !== 0x50 || buf[1] !== 0x4b) {
      throw new Error('File content is not a valid PPTX')
    }
    return
  }

  if (ext === '.ppt') {
    // OLE Compound File
    if (buf[0] !== 0xd0 || buf[1] !== 0xcf || buf[2] !== 0x11 || buf[3] !== 0xe0) {
      throw new Error('File content is not a valid PPT')
    }
    return
  }

  throw new Error('Unsupported file type')
}

export function assertTrainingFileMagic(fullPath: string, originalName: string) {
  const fd = fs.openSync(fullPath, 'r')
  const buf = Buffer.alloc(8)
  try {
    fs.readSync(fd, buf, 0, 8, 0)
  } finally {
    fs.closeSync(fd)
  }
  assertTrainingFileMagicFromBuffer(buf, originalName)
}
