import Link from "next/link";
import Image from "next/image";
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
      <Image src={"/images/symbol.png"} alt="Polityra" width={20} height={20}/>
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
