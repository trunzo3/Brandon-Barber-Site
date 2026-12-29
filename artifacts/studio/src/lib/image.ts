const MAX_EDGE = 1200;

function draw(
  source: CanvasImageSource,
  width: number,
  height: number,
  mirror = false,
): string {
  if (!width || !height)
    throw new Error("That photo is empty. Please try another one.");
  // The selfie viewfinder uses a centered 4:5 cover crop. Leave uploads uncropped.
  const sourceWidth = width,
    sourceHeight = height;
  if (mirror) {
    width = Math.min(sourceWidth, (sourceHeight * 4) / 5);
    height = (width * 5) / 4;
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");
  if (mirror) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(
    source,
    (sourceWidth - width) / 2,
    (sourceHeight - height) / 2,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas.toDataURL("image/jpeg", 0.86);
}

/** Any image the browser can decode, as a JPEG data URL no longer than 1200px. */
export async function compressPhoto(blob: Blob): Promise<string> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error(
        "That file could not be opened as a photo. A JPEG or PNG will work.",
      );
    }
    return draw(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const captureFrame = (video: HTMLVideoElement) =>
  draw(video, video.videoWidth, video.videoHeight, true);

/** Sample portraits are files. The styling service needs a data URL. */
export async function photoFromPath(path: string): Promise<string> {
  if (path.startsWith("data:")) return path;
  const response = await fetch(path);
  if (!response.ok)
    throw new Error("The sample photo did not load. Please try again.");
  return compressPhoto(await response.blob());
}
