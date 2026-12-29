import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, ImageUp, X } from 'lucide-react';
import { ErrorNote } from '@/components/studio-ui';
import { captureFrame, compressPhoto, photoFromPath } from '@/lib/image';
import { errorMessage } from '@/lib/errors';
import { samplePath } from '@/lib/samples';

interface PhotoStepProps {
  photo: string | null;
  onPhoto: (photo: string) => void;
  onContinue: () => void;
  onFile?: { path: string; name: string };
}

export function PhotoStep({ photo, onPhoto, onContinue, onFile }: PhotoStepProps) {
  const [camera, setCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const upload = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | null = null;
    let live = true;
    setReady(false);
    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
        if (!live || !video.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        if (live) setReady(true);
      } catch {
        if (!live) return;
        setCamera(false);
        setProblem('The camera did not open. Allow camera access in your browser, or upload a photo instead.');
      }
    };
    void start();
    return () => {
      live = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [camera]);

  const accept = async (load: () => Promise<string>) => {
    setBusy(true);
    setProblem('');
    try {
      onPhoto(await load());
      setCamera(false);
    } catch (error) {
      setProblem(errorMessage(error, 'That photo did not load. Please try another one.'));
    } finally {
      setBusy(false);
    }
  };
  const onUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void accept(() => compressPhoto(file));
  };
  const takePhoto = () => {
    if (!video.current) return;
    const element = video.current;
    void accept(async () => captureFrame(element));
  };

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
      <div className="md:order-2">
        <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]" tabIndex={-1}>First, let me look at you.</h1>
        <p className="mt-5 max-w-[34rem] text-lg text-muted-foreground">
          Face the light, look straight ahead, and keep your hair as it falls today. Hats off.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          {camera ? (
            <>
              <button type="button" className="btn btn-cape" disabled={!ready || busy} onClick={takePhoto} data-testid="button-capture">
                <Camera size={19} /> {ready ? 'Take the photo' : 'Opening the camera'}
              </button>
              <button type="button" className="btn btn-line" onClick={() => setCamera(false)} data-testid="button-close-camera"><X size={18} /> Close camera</button>
            </>
          ) : (
            <>
              {photo ? <button type="button" className="btn btn-cape w-full sm:w-auto" disabled={busy} onClick={onContinue} data-testid="button-use-photo">Use this photo</button> : null}
              <button type="button" className={`btn ${photo ? 'btn-line' : 'btn-cape'}`} disabled={busy} onClick={() => { setProblem(''); setCamera(true); }} data-testid="button-open-camera"><Camera size={19} /> {photo ? 'Retake' : 'Take a selfie'}</button>
              <button type="button" className="btn btn-line" disabled={busy} onClick={() => upload.current?.click()} data-testid="button-upload"><ImageUp size={19} /> {busy ? 'Preparing' : photo ? 'Upload another' : 'Upload a photo'}</button>
            </>
          )}
          <input ref={upload} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Upload a photo" onChange={onUpload} data-testid="input-photo" />
        </div>
        {problem ? <div className="mt-5"><ErrorNote testId="status-photo-error">{problem}</ErrorNote></div> : null}
        {onFile ? (
          <button type="button" className="link mt-4" disabled={busy} onClick={() => void accept(() => photoFromPath(onFile.path))} data-testid="button-photo-on-file">Use the photo on file for {onFile.name}</button>
        ) : null}

        <div className="mt-8 border-t border-border pt-5">
          <p>Just looking around? Borrow a sample face.</p>
          <div className="mt-3 flex gap-3">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" disabled={busy} onClick={() => void accept(() => photoFromPath(samplePath(n, 'before')))} className="group size-20 overflow-hidden bg-secondary" aria-label={`Use sample photo ${n}`} data-testid={`button-sample-${n}`}>
                <img src={samplePath(n, 'before')} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />
              </button>
            ))}
          </div>
        </div>
        <p className="mt-6 max-w-[34rem] text-[0.9375rem] text-muted-foreground" data-testid="text-photo-disclosure">
          Your photo is saved in this browser. When you ask for recommendations or a preview, it is sent to Google Gemini. You will be told again before that happens.
        </p>
      </div>

      <div className="relative aspect-[4/5] overflow-hidden bg-cape md:sticky md:top-6">
        {camera ? (
          <>
            <video ref={video} muted playsInline className="size-full -scale-x-100 object-cover" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-[20%] bottom-[24%] top-[12%] rounded-[50%] border border-ivory/80" />
          </>
        ) : photo ? (
          <img key={photo.length} src={photo} alt="Your chosen portrait" className="settle size-full object-cover" data-testid="img-chosen-photo" />
        ) : (
          <button type="button" onClick={() => setCamera(true)} className="group size-full text-left text-ivory" aria-label="Open the camera" data-testid="button-mirror">
            <svg viewBox="0 0 400 500" className="size-full" aria-hidden="true" fill="none" stroke="currentColor">
              <ellipse cx="200" cy="200" rx="92" ry="124" className="origin-center transition-transform duration-700 group-hover:scale-105" strokeDasharray="2 7" />
              <path d="M200 40v320M80 200h240" opacity=".35" />
              <path d="M0 500c22-92 92-104 142-134 18 22 98 22 116 0 50 30 120 42 142 134" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
