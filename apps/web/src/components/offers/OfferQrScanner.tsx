import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { decodeOfferRedeemPayload } from "@promorang/shared";
import { requestCameraStream } from "@/lib/nativeWebApis";
import { useI18n } from "@/i18n/I18nContext";
import { merchantCounterCopy } from "@/i18n/merchant-counter-copy";

type BarcodeDetectorLike = { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue?: string }>> };
function createDetector(): BarcodeDetectorLike | null {
  if (typeof window === "undefined") return null;
  const Detector = (window as Window & { BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
  if (!Detector) return null;
  try { return new Detector({ formats: ["qr_code"] }); } catch { return null; }
}

export function OfferQrScanner({ onCode, disabled }: { onCode: (code: string) => void; disabled?: boolean }) {
  const { locale } = useI18n();
  const copy = merchantCounterCopy[locale];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onCodeRef = useRef(onCode);
  const disabledRef = useRef(disabled);
  onCodeRef.current = onCode;
  disabledRef.current = disabled;
  const [supported] = useState(() => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && !!createDetector());
  const [active, setActive] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (disabled) setActive(false);
  }, [disabled]);

  useEffect(() => {
    if (!active || disabled) return;
    let stream: MediaStream | null = null;
    let frame = 0;
    let cancelled = false;
    const video = videoRef.current;
    const stop = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (video) video.srcObject = null;
    };
    const fail = () => {
      stop();
      if (!cancelled) { setError(true); setActive(false); setOpening(false); }
    };
    const start = async () => {
      setOpening(true);
      setError(false);
      const detector = createDetector();
      if (!detector || !video) { fail(); return; }
      try {
        const obtained = await requestCameraStream();
        if (cancelled) { obtained?.getTracks().forEach((track) => track.stop()); return; }
        if (!obtained) { fail(); return; }
        stream = obtained;
        video.srcObject = stream;
        await video.play();
        if (cancelled) { stop(); return; }
        setOpening(false);
        const tick = async () => {
          if (cancelled || disabledRef.current) return;
          try {
            const codes = await detector.detect(video);
            if (cancelled || disabledRef.current) return;
            const code = codes.map(item => decodeOfferRedeemPayload(item.rawValue || "")).find(Boolean);
            if (code) { stop(); setActive(false); onCodeRef.current(code); return; }
          } catch { if (cancelled) return; }
          if (!cancelled) frame = window.requestAnimationFrame(() => { void tick(); });
        };
        void tick();
      } catch { fail(); }
    };
    void start();
    return () => {
      cancelled = true;
      if (frame) window.cancelAnimationFrame(frame);
      stop();
    };
  }, [active, disabled]);

  if (!supported) return <p className="text-sm text-muted-foreground" role="status">{copy.cameraUnavailable}</p>;
  return (
    <div className="space-y-3">
      {active ? <div className="overflow-hidden rounded-xl bg-black"><video ref={videoRef} className="aspect-[4/3] max-h-64 w-full object-cover" muted playsInline autoPlay /></div> : null}
      <Button data-camera-trigger="" aria-expanded={active} type="button" variant={active ? "outline" : "secondary"} disabled={disabled} onClick={() => { setOpening(false); setError(false); setActive(value => !value); }} className="min-h-11 w-full gap-2">
        {active ? <CameraOff className="h-4 w-4" aria-hidden /> : <Camera className="h-4 w-4" aria-hidden />}
        {active ? copy.close : copy.camera}
      </Button>
      {active && opening ? <p className="text-sm text-muted-foreground" role="status">{copy.cameraBusy}</p> : null}
      {error ? <p className="text-sm text-destructive" role="alert">{copy.cameraFailed}</p> : null}
    </div>
  );
}
