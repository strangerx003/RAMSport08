import type { ImgHTMLAttributes } from "react";

/** The approved RAMSport mark. Keep this component as the single source for
 *  visible product branding so future screens do not reintroduce placeholder
 *  letter marks. */
export default function BrandLogo({ className = "", alt = "RAMSport", ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  return <img className={`brand-logo ${className}`.trim()} src="/brand/ramsport-logo.png" alt={alt} {...props}/>;
}
