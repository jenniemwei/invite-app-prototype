import Image from "next/image";

/** Shared website and in-app brand asset; preserve the supplied proportions. */
export function PSLogo({ width = 104 }: { width?: number }) {
  return (
    <Image
      src="/pslogo.png"
      alt="P.S."
      width={936}
      height={648}
      unoptimized
      style={{ display: "block", width, height: "auto", maxWidth: "100%" }}
    />
  );
}
