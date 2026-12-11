import Image from "next/image";
import logo from "@/assets/arc-flame.jpg";

type BrandLogoProps = {
  account?: boolean;
  className?: string;
};

export default function BrandLogo({
  account = false,
  className = "",
}: BrandLogoProps) {
  const placement = account ? "mx-auto w-80" : "-ml-6 w-56";

  return (
    <Image
      src={logo}
      alt="Arc & Flame — Handmade Silver Jewellery"
      className={`h-auto max-w-full mix-blend-darken ${placement} ${className}`}
      loading="eager"
      unoptimized
    />
  );
}
