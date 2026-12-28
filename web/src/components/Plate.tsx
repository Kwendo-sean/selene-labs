import Image from "next/image";

/**
 * An image under the dithered duotone treatment — the reference's signature,
 * and the thing that holds the whole page together visually.
 *
 * With no source it falls back to a dithered field rather than a grey box,
 * so a project without a screenshot yet still belongs to the page. The
 * halftone screen is identical either way, which is why the placeholder
 * doesn't read as missing.
 */
export function Plate({
  src,
  alt,
  label,
  className = "",
  priority = false,
}: {
  src?: string | null;
  alt?: string;
  /** Shown bottom-left when there is no image. */
  label?: string;
  className?: string;
  priority?: boolean;
}) {
  if (!src) {
    return (
      <div className={`dither-field relative ${className}`}>
        {label ? (
          <span className="label absolute bottom-4 left-4 !text-ink/60">
            {label}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`dither ${className}`}>
      <Image
        src={src}
        alt={alt ?? ""}
        fill
        priority={priority}
        sizes="(min-width: 768px) 60vw, 100vw"
        className="dither-src object-cover"
      />
    </div>
  );
}
