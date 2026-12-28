"use client";

import type { CSSProperties, ReactNode } from "react";
import { fitVw, useFitText } from "@/lib/fit";

type Props = {
  text: string;
  className?: string;
  style?: CSSProperties;
  /** Share of the container width the line takes. 1 touches both margins,
   *  which at display sizes reads as cramped — the default leaves air. */
  fill?: number;
  children?: (content: ReactNode) => ReactNode;
};

/**
 * One line of display type, measured to the width of its parent.
 *
 * Renders at the `fitVw` estimate on the server so the first paint is close,
 * then swaps to the measured size once the font is ready. The parent must be
 * the element whose width the line should match.
 */
export function FitLine({ text, className, style, fill = 0.82 }: Props) {
  const { ref, size } = useFitText(text, { fill });

  return (
    <span
      ref={ref}
      className={className}
      style={{
        ...style,
        fontSize: size ? `${size}px` : fitVw(text, { fill }),
      }}
    >
      {text}
    </span>
  );
}
