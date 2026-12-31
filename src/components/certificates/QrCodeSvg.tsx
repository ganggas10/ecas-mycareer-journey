import { useMemo } from "react";
import { generateQrMatrix } from "@/lib/qrcode";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
  ariaLabel?: string;
}

export function QrCodeSvg({
  value,
  size = 128,
  fgColor = "#0f172a",
  bgColor = "#ffffff",
  className,
  ariaLabel = "QR Code",
}: QrCodeSvgProps) {
  const matrix = useMemo(() => generateQrMatrix(value || "https://mycareerjourney.app"), [value]);
  const quiet = 2;
  const viewSize = matrix.length + quiet * 2;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={ariaLabel}
      className={className}
    >
      <rect width={viewSize} height={viewSize} fill={bgColor} />
      <g fill={fgColor}>
        {matrix.map((row, r) =>
          row.map((dark, c) =>
            dark ? <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} /> : null,
          ),
        )}
      </g>
    </svg>
  );
}
