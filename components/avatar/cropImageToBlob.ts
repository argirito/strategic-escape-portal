import type { Area } from 'react-easy-crop'

const OUTPUT_SIZE_PX = 512

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error('Could not load image')))
    image.src = src
  })

// Draws the selected crop region onto a fixed 512x512 canvas, regardless of
// the source photo's resolution: a header avatar never needs more than
// that, and fixing the output size keeps the uploaded file small and
// predictable no matter what camera it came from. imageSrc is always a
// local blob: URL (URL.createObjectURL on an already-HEIC-converted File),
// never a remote URL, so this never taints the canvas.
export const cropImageToBlob = async (
  imageSrc: string,
  cropPixels: Area
): Promise<Blob> => {
  const image = await loadImage(imageSrc)
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE_PX
  canvas.height = OUTPUT_SIZE_PX
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas is not supported in this browser')
  }

  context.drawImage(
    image,
    cropPixels.x,
    cropPixels.y,
    cropPixels.width,
    cropPixels.height,
    0,
    0,
    OUTPUT_SIZE_PX,
    OUTPUT_SIZE_PX
  )

  return new Promise((resolve, reject) => {
    context.canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('JPEG encoding failed'))),
      'image/jpeg',
      0.9
    )
  })
}
