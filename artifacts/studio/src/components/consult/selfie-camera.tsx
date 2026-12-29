import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Timer, X } from "lucide-react";
import { captureFrame } from "@/lib/image";

interface CameraProps {
  onClose: () => void;
  onConfirm: (photo: string) => void;
}

export function SelfieCamera({ onClose, onConfirm }: CameraProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [shot, setShot] = useState("");
  const [ready, setReady] = useState(false);
  const [timer, setTimer] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState("");

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (shot || problem) return;
    const player = video.current!;
    let stream: MediaStream | undefined;
    let closed = false;
    const fail = () => {
      if (closed) return;
      setSeconds(0);
      setReady(false);
      setProblem(
        "Allow camera access in your browser, or close this screen and upload a photo.",
      );
    };
    const open = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        if (closed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream.getVideoTracks()[0]?.addEventListener("ended", fail);
        player.muted = true;
        player.srcObject = stream;
        await player.play();
      } catch {
        fail();
      }
    };
    const pauseTimer = () => {
      if (document.hidden) setSeconds(0);
    };
    document.addEventListener("visibilitychange", pauseTimer);
    void open();
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", pauseTimer);
      stream?.getTracks().forEach((track) => track.stop());
      player.srcObject = null;
    };
  }, [shot, problem]);

  function capture() {
    setSeconds(0);
    const player = video.current;
    if (!player || document.hidden) return;
    try {
      if (player.readyState < 2 || player.paused) throw new Error();
      setShot(captureFrame(player));
    } catch {
      setProblem("The camera paused. Try again when your face is in view.");
    }
    setReady(false);
  }

  useEffect(() => {
    if (!seconds) return;
    const tick = window.setTimeout(() => {
      if (seconds === 1) capture();
      else setSeconds(seconds - 1);
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [seconds]);

  return (
    <dialog
      ref={dialog}
      aria-label="Selfie camera"
      onCancel={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-ink p-0 text-ivory backdrop:bg-ink"
    >
      <div className="flex h-full flex-col items-center pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="flex min-h-14 w-full max-w-xl items-center justify-between px-4">
          <button
            type="button"
            className="grid size-11 place-items-center"
            aria-label="Close camera"
            onClick={onClose}
            data-testid="button-close-camera"
          >
            <X />
          </button>
          <h2 className="font-serif text-2xl">
            {shot ? "Your portrait" : "Selfie"}
          </h2>
          <button
            type="button"
            aria-label="Three-second timer"
            aria-pressed={timer}
            disabled={!!seconds}
            onClick={() => setTimer(!timer)}
            data-testid="button-timer"
            className={`flex min-h-11 items-center gap-1 text-sm ${timer ? "text-brass" : ""} ${shot || problem ? "invisible" : ""}`}
          >
            <Timer size={19} />
            {timer ? "3s" : "Off"}
          </button>
        </header>
        <div className="flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
          <div className="relative aspect-[4/5] w-[min(100%,80cqh)] overflow-hidden bg-black">
            {shot ? (
              <img
                src={shot}
                className="size-full object-contain"
                alt="Your captured selfie"
              />
            ) : problem ? (
              <p
                role="alert"
                className="grid h-full place-content-center p-4 text-center text-sm"
              >
                {problem}
              </p>
            ) : (
              <>
                <video
                  ref={video}
                  autoPlay
                  muted
                  playsInline
                  onPlaying={() => setReady(true)}
                  className="size-full -scale-x-100 object-cover"
                />
                {ready ? (
                  <div
                    aria-hidden
                    className="absolute inset-x-[17%] top-[9%] h-[70%] rounded-[50%] border border-ivory/80 shadow-[0_0_0_100vmax_rgba(0,0,0,.2)]"
                  />
                ) : null}
                <div
                  role="status"
                  className="absolute inset-0 grid place-items-center drop-shadow-lg"
                >
                  {seconds ? (
                    <span className="font-serif text-8xl">{seconds}</span>
                  ) : !ready ? (
                    "Opening camera…"
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex min-h-24 flex-col items-center justify-center gap-2 px-3 py-3 text-center">
          {shot ? (
            <div className="flex gap-3">
              <button
                type="button"
                className="btn btn-line"
                onClick={() => setShot("")}
                data-testid="button-retake"
              >
                Retake
              </button>
              <button
                type="button"
                className="btn btn-ivory"
                onClick={() => onConfirm(shot)}
                data-testid="button-use-photo"
              >
                Use this photo
              </button>
            </div>
          ) : problem ? (
            <button
              type="button"
              className="btn btn-ivory"
              onClick={() => setProblem("")}
            >
              Try again
            </button>
          ) : (
            <>
              <p className="text-sm">
                {seconds
                  ? "Tap to cancel"
                  : "Keep your hair and chin inside the oval."}
              </p>
              <button
                type="button"
                disabled={!ready}
                aria-label={seconds ? "Cancel countdown" : "Take the photo"}
                data-testid="button-capture"
                className="grid size-[clamp(3rem,10dvh,5rem)] place-items-center rounded-full border-2 border-brass p-1 active:scale-95 disabled:opacity-40"
                onClick={() =>
                  seconds ? setSeconds(0) : timer ? setSeconds(3) : capture()
                }
              >
                <span
                  className={
                    seconds
                      ? "size-1/2 rounded-sm bg-brass"
                      : "size-full rounded-full bg-ivory"
                  }
                />
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
