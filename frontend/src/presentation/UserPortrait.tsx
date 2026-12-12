import { useState } from "react";

export function UserPortrait({ src, className, initials }: { src?: string; className: string; initials: string }) {
  const [failed, setFailed] = useState("");
  if (src && failed !== src) {
    return <img className={className} src={src} alt="" loading="lazy" crossOrigin="use-credentials" onError={() => setFailed(src)} />;
  }
  return <span className={className} aria-hidden="true">{initials}</span>;
}
