/**
 * Polityra Atlas hero atmosphere.
 * A restrained teal-and-amber field over the ivory canvas; no external assets or JS.
 */
const css = `
.atlas-hero__grid {
  position: absolute;
  inset: -2px;
  opacity: .22;
  background-image:
    linear-gradient(to right, rgba(23,43,50,.055) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(23,43,50,.055) 1px, transparent 1px);
  background-size: 72px 72px;
  -webkit-mask-image: radial-gradient(ellipse 75% 72% at 50% 40%, #000 18%, transparent 100%);
  mask-image: radial-gradient(ellipse 75% 72% at 50% 40%, #000 18%, transparent 100%);
}
.atlas-hero__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 68% 58% at 50% 88%, rgba(23,107,103,.19), transparent 72%),
    radial-gradient(ellipse 34% 34% at 12% 100%, rgba(214,168,95,.13), transparent 74%),
    radial-gradient(ellipse 34% 34% at 91% 100%, rgba(23,107,103,.10), transparent 74%);
}
.atlas-hero__contour {
  position: absolute;
  width: min(74vw, 880px);
  aspect-ratio: 1;
  right: -17%;
  top: 2%;
  border: 1px solid rgba(23,107,103,.10);
  border-radius: 50%;
  box-shadow: 0 0 0 48px rgba(23,107,103,.025), 0 0 0 96px rgba(23,107,103,.02);
}
.atlas-hero__fade {
  position: absolute;
  inset: 45% 0 0;
  background: linear-gradient(to bottom, transparent, #F5F6F2 96%);
}
@media (prefers-reduced-motion: reduce) {
  .atlas-hero__grid { animation: none; }
}
`;

export default function HeroBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#F5F6F2]">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="atlas-hero__glow" />
      <div className="atlas-hero__grid" />
      <div className="atlas-hero__contour" />
      <div className="atlas-hero__fade" />
    </div>
  );
}
