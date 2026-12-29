import {CropPhoto} from './crop-photo';
import { SelfieCamera } from './selfie-camera';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Camera, ImageUp } from 'lucide-react';
import { ErrorNote } from '@/components/studio-ui';
import { compressPhoto, photoFromPath } from '@/lib/image';
import { errorMessage } from '@/lib/errors';
import { samplePath } from '@/lib/samples';

interface PhotoStepProps {
  photo: string | null;
  onPhoto: (photo: string) => void;
  onContinue: () => void;
  onFile?: { path: string; name: string };
}

export function PhotoStep({ photo, onPhoto, onContinue, onFile }: PhotoStepProps) {
  const [crop,setCrop] = useState('');
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const upload = useRef<HTMLInputElement>(null);

  const accept = async (load: () => Promise<string>, adjust = false) => {
    setBusy(true);
    setProblem('');
    try {
      const image = await load();
      if(adjust) setCrop(image); else onPhoto(image);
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
    if (file) void accept(() => compressPhoto(file), true);
  };
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16">
      <div className="md:order-2">
        <h1 className="display text-[clamp(2.75rem,7vw,5.5rem)]" tabIndex={-1}>First, let me look at you.</h1>
        <p className="mt-5 max-w-[34rem] text-lg text-muted-foreground">
          Face the light, look straight ahead, and keep your hair as it falls today. Hats off.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          {crop && <CropPhoto src={crop} onClose={()=>setCrop('')} onConfirm={image=>{onPhoto(image);setCrop('');onContinue()}}/>}
          {photo && !crop && !camera && <button className="btn btn-line" onClick={()=>setCrop(photo)}>Crop photo</button>}
          {camera && <SelfieCamera onClose={() => setCamera(false)} onConfirm={(shot) => {
            onPhoto(shot);
            setCamera(false);
            onContinue();
          }} />}
          {!camera && !crop && photo ? <button type="button" className="btn btn-cape w-full sm:w-auto" disabled={busy} onClick={onContinue} data-testid="button-use-photo">Use this photo</button> : null}
          <button type="button" className={`btn ${photo ? 'btn-line' : 'btn-cape'}`} disabled={busy} onClick={() => { setProblem(''); setCamera(true); }} data-testid="button-open-camera"><Camera size={19} /> {photo ? 'Retake' : 'Take a selfie'}</button>
          <button type="button" className="btn btn-line" disabled={busy} onClick={() => upload.current?.click()} data-testid="button-upload"><ImageUp size={19} /> {busy ? 'Preparing' : photo ? 'Upload another' : 'Upload a photo'}</button>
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
          Your photo is saved in this browser. Finishing the questions sends your photo and answers to Google Gemini for three recommendations and your first preview.
        </p>
      </div>

      <div className="relative aspect-[4/5] overflow-hidden bg-cape md:sticky md:top-6">
        {photo ? (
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
