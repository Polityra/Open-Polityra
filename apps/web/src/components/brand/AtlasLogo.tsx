import Link from "next/link";

export function PolityraMark({
  className = "h-8 w-8",
  star = "#D6A85F",
  body = "#176B67",
}: {
  className?: string;
  star?: string;
  body?: string;
}) {
  return (
    <svg viewBox="276 276 528 528" className={className} aria-hidden="true" focusable="false">
      <path
        fill={star}
        d="M540 284 L600 540 L540 797 L480 540 Z M284 540 L540 480 L797 540 L540 600 Z"
      />
      <path fill={body} d="M378 418 L540 398 L702 418 L702 661 L540 682 L378 661 Z" />
    </svg>
  );
}

export function AtlasLogo({
  href = "/",
  tone = "light",
  className = "",
  markClassName = "h-8 w-8",
}: {
  href?: string | null;
  tone?: "light" | "dark";
  className?: string;
  markClassName?: string;
}) {
  const content = (
    <>
      <PolityraMark className={markClassName} />
      <span className={`text-[13px] font-semibold tracking-[0.13em] ${tone === "dark" ? "text-white" : "text-[#172B32]"}`}>
        POLITYRA <span className="font-medium">ATLAS</span>
      </span>
    </>
  );
  const classes = `inline-flex items-center gap-2.5 ${className}`;
  if (href === null) return <span className={classes}>{content}</span>;
  return <Link href={href} aria-label="Polityra Atlas home" className={classes}>{content}</Link>;
}
