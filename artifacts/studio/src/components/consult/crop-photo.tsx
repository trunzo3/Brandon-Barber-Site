import { useLayoutEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { X } from "lucide-react";

interface Props {
  src: string;
  onClose: () => void;
  onRetake?: () => void;
  onConfirm: (image: string) => void;
}
export function CropPhoto({ src, onClose, onRetake, onConfirm }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    const node = modal.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  async function confirm() {
    if (!area || busy) return;
    setBusy(true);
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      if (!modal.current?.open) return;
      const canvas = document.createElement("canvas");
      canvas.width = area.width;
      canvas.height = area.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error();
      ctx.drawImage(
        image,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        area.width,
        area.height,
      );
      onConfirm(canvas.toDataURL("image/jpeg", 0.93));
    } catch {
      setError("Could not crop this photo. Try another image.");
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={modal}
      onCancel={onClose}
      aria-label="Crop portrait"
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-auto bg-ink p-0 text-ivory backdrop:bg-ink"
    >
      <div className="mx-auto flex h-full max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex min-h-14 items-center justify-between px-4">
          <button
            aria-label="Cancel crop"
            onClick={onClose}
            className="grid size-11 place-items-center"
          >
            <X />
          </button>
          <h2 className="font-serif text-2xl">Crop portrait</h2>
          <button
            className="min-h-11 text-brass"
            onClick={() => {
              setZoom(1);
              setCrop({ x: 0, y: 0 });
            }}
          >
            Reset
          </button>
        </header>
        <div className="relative min-h-44 flex-1 overflow-hidden bg-black">
          <Cropper
            image={src}
            aspect={4 / 5}
            objectFit="contain"
            crop={crop}
            zoom={zoom}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setArea(pixels)}
            onCropAreaChange={(_, pixels) => setArea(pixels)}
            style={{ cropAreaStyle: { borderColor: "#d5b981" } }}
          />
        </div>
        <div className="space-y-3 px-5 py-4 text-center">
          <p className="text-sm">
            Drag to frame your hair and chin. Pinch to zoom.
          </p>
          <label className="flex items-center gap-4 text-sm">
            Zoom
            <input
              className="h-9 min-w-0 flex-1 accent-brass"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
            <span className="tabular-nums">{zoom.toFixed(1)}×</span>
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-center gap-2">
            <button
              className="btn btn-line !px-4"
              onClick={onRetake ?? onClose}
              data-testid={onRetake ? "button-retake" : "button-cancel-crop"}
            >
              {onRetake ? "Retake" : "Cancel"}
            </button>
            <button
              className="btn btn-ivory !px-4"
              disabled={!area || busy}
              onClick={confirm}
              data-testid="button-use-photo"
            >
              Use this photo
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
