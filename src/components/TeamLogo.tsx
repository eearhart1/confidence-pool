/* eslint-disable @next/next/no-img-element */

/** Team logo from ESPN's image CDN, keyed by the team abbreviation ESPN uses. */
export default function TeamLogo({ abbr, size = 24, className = "" }: { abbr: string; size?: number; className?: string }) {
  return (
    <img
      src={`https://a.espncdn.com/i/teamlogos/nfl/500/${abbr.toLowerCase()}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
