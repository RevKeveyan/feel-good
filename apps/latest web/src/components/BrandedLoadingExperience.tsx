import { useEffect, useState } from "react";
import introImage from "../../../../packages/shared/assets/feel-good-loading-original.gif";

const INTRO_STORAGE_KEY = "feel-good-branded-intro-seen";

function WelcomeGif({ className, onLoad }: { className: string; onLoad: () => void }) {
  return (
    <img
      src={introImage}
      alt="A welcome from Suzzi Hartery, founder of The Feel Good Society"
      className={className}
      fetchPriority="high"
      decoding="async"
      onLoad={onLoad}
      onError={onLoad}
    />
  );
}

export function BrandedLoadingExperience({
  forceReplay = false,
  contained = false,
  onComplete,
}: {
  forceReplay?: boolean;
  contained?: boolean;
  onComplete?: () => void;
}) {
  const [visible, setVisible] = useState(contained);
  const [leaving, setLeaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "true";
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen && !forceReplay && !contained) return;

    setLeaving(false);
    setVisible(true);
    if (!loaded) return;
    const leaveTimer = window.setTimeout(() => setLeaving(true), reduce ? 500 : 2200);
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
      try { window.sessionStorage.setItem(INTRO_STORAGE_KEY, "true"); } catch { /* Storage is optional. */ }
    }, reduce ? 1100 : 3400);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, [forceReplay, contained, onComplete, loaded]);

  if (!visible) return null;

  if (contained) {
    return (
      <div className={`aspect-[390/591] w-full overflow-hidden bg-background transition-opacity duration-[1200ms] ease-out motion-reduce:duration-[600ms] sm:aspect-[528/650] sm:rounded-[2rem] sm:shadow-sm sm:ring-1 sm:ring-foreground/5 ${leaving ? "opacity-0" : "opacity-100"}`}>
        <WelcomeGif onLoad={() => setLoaded(true)} className="block h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-[100] flex h-dvh w-full items-center justify-center overflow-hidden bg-muted transition-opacity duration-[1200ms] ease-out motion-reduce:duration-[600ms] sm:p-6 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
      role="status"
      aria-label="The Feel Good Society is loading"
    >
      <div className="aspect-[390/591] w-full max-w-[528px] overflow-hidden bg-background sm:aspect-[528/650] sm:rounded-[2rem] sm:shadow-sm sm:ring-1 sm:ring-foreground/5">
        <WelcomeGif onLoad={() => setLoaded(true)} className="block h-full w-full object-cover" />
      </div>
    </div>
  );
}
