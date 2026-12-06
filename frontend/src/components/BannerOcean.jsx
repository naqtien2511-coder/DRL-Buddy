import { useEffect, useId, useState } from "react";
import InteractiveWhale from "./InteractiveWhale.jsx";

export const BANNER_SESSION_KEY = "drl_buddy_banner_session_v1";
export default function BannerOcean({managed=false}) {
  const id = useId().replace(/:/g, "");
  const [arriving] = useState(() => {
    try { return !managed&&!sessionStorage.getItem(BANNER_SESSION_KEY); } catch { return !managed; }
  });
  useEffect(() => {
    try { sessionStorage.setItem(BANNER_SESSION_KEY, "1"); } catch { /* Storage may be unavailable in private browsing. */ }
  }, []);
  return (
    <>
      <div className={`banner-sea ${arriving ? "is-arriving" : ""}`} aria-hidden="true">
        {[0, 1, 2].map(layer => (
          <svg key={layer} className={`banner-wave banner-wave-${layer}`} viewBox="0 0 2880 160" preserveAspectRatio="none">
            <defs><path id={`${id}-sea-${layer}`} d="M0 60Q180 10 360 60T720 60T1080 60T1440 60V160H0Z" /></defs>
            <use href={`#${id}-sea-${layer}`} /><use href={`#${id}-sea-${layer}`} x="1440" />
          </svg>
        ))}
      </div>
      <InteractiveWhale compact arriving={arriving} />
    </>
  );
}
