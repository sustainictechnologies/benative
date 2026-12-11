// Photos straight from a phone or camera are often 4–8 MB. Before upload, the builder shrinks a photo to at most
// 2400 px on its long side and saves it as a JPEG: still sharp everywhere on the site (pages show photos at
// 1600 px at most), at a fraction of the size, and quicker to upload on a slow connection. The camera's hidden
// details, such as where the photo was taken, are left out too.
// A photo the browser cannot read, or that would not get smaller, is uploaded as it is.

const LONG_SIDE = 2400
const QUALITY   = 0.85

export async function shrinkPhoto(file: File): Promise<File> {
  // GIFs may move and SVGs are drawings: both are uploaded as they are
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type)) return file

  try {
    const photo  = await createImageBitmap(file, { imageOrientation: 'from-image' })   // turned the way the camera was held
    const scale  = Math.min(1, LONG_SIDE / Math.max(photo.width, photo.height))
    const width  = Math.round(photo.width  * scale)
    const height = Math.round(photo.height * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) { photo.close(); return file }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(photo, 0, 0, width, height)
    photo.close()

    // A PNG with see-through parts (a logo, say) stays a PNG, so those parts don't turn black
    const keepPng = file.type === 'image/png' && hasSeeThroughParts(ctx, width, height)
    const type    = keepPng ? 'image/png' : 'image/jpeg'
    const blob    = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, QUALITY))
    if (!blob || blob.size >= file.size) return file

    const name = `${file.name.replace(/\.[^.]*$/, '') || 'photo'}.${keepPng ? 'png' : 'jpg'}`
    return new File([blob], name, { type, lastModified: file.lastModified })
  } catch {
    return file
  }
}

function hasSeeThroughParts(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const pixels = ctx.getImageData(0, 0, width, height).data
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 255) return true
  return false
}
