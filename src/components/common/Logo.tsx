import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface LogoProps {
  to?: string;
  compact?: boolean;
  inverted?: boolean;
  className?: string;
}

export function EcasMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const navyClass = inverted
    ? "fill-white"
    : "fill-[#152C4A] dark:fill-slate-100";
  const blueClass = inverted
    ? "fill-[#4C84FF]"
    : "fill-[#2B64E8] dark:fill-[#4C84FF]";
  const tealClass = "fill-[#00AEB3] dark:fill-[#14C8CC]";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Briefcase Handle */}
      <path
        d="M36 33V25C36 16.7157 42.7157 10 51 10H57C65.2843 10 72 16.7157 72 25V33H62V25C62 22.2386 59.7614 20 57 20H51C48.2386 20 46 22.2386 46 25V33H36Z"
        className={navyClass}
      />
      {/* Upper-Left Navy Briefcase Body */}
      <path
        d="M8 52C8 40.9543 16.9543 32 28 32H77L55 54L38 41L8 74V52Z"
        className={navyClass}
      />
      {/* Upper-Right Royal Blue Accent */}
      <path
        d="M95 36C98.2 39.2 100 43.7 100 48.5V52H79L95 36Z"
        className={blueClass}
      />
      {/* Lower-Left Royal Blue Accent */}
      <path
        d="M8 94L25 76V116H24C15.1634 116 8 108.837 8 100V94Z"
        className={blueClass}
      />
      {/* Bold Navy E Stem, Middle & Bottom Bars */}
      <path
        d="M31 70L38 63L55 76L67 64H95V83H47V97H100V100C100 108.837 92.8366 116 84 116H31V70Z"
        className={navyClass}
      />
      {/* Vibrant Teal Upward Growth Arrow */}
      <path
        d="M8 81L37.5 48.5L54.5 61.5L92.5 23.5L83 15L118 8L111 43L102.5 33.5L56 79.5L38.5 66L8 98V81Z"
        className={tealClass}
      />
    </svg>
  );
}

export function Logo({
  to = "/",
  compact = false,
  inverted = false,
  className,
}: LogoProps) {
  const wordmarkColor = inverted
    ? "text-white"
    : "text-[#152C4A] dark:text-white";
  const subColor = inverted
    ? "text-slate-200"
    : "text-[#152C4A]/90 dark:text-slate-200";

  return (
    <Link
      to={to}
      aria-label="ECAS MyCareer"
      className={cn("inline-flex items-center gap-2.5", className)}
    >
      <EcasMark className="h-9 w-9 sm:h-10 sm:w-10" inverted={inverted} />

      {!compact && (
        <div className="flex flex-col leading-none">
          {/* ECAS Wordmark with signature teal triangle inside A */}
          <span
            className={cn(
              "inline-flex items-baseline text-[21px] font-extrabold tracking-[0.06em]",
              wordmarkColor,
            )}
          >
            <span>EC</span>
            <svg
              viewBox="0 0 26 22"
              className="mx-[0.5px] inline-block h-[17px] w-[20px] translate-y-[0.5px]"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M13 1L24.5 21H19.4L13 9.4L6.6 21H1.5L13 1Z"
                fill="currentColor"
              />
              <path
                d="M13 13.4L17 21H9L13 13.4Z"
                className="fill-[#00AEB3] dark:fill-[#14C8CC]"
              />
            </svg>
            <span className="sr-only">A</span>
            <span>S</span>
          </span>

          {/* MyCareer thin geometric subtitle */}
          <span
            className={cn(
              "mt-0.5 text-[12px] font-light tracking-[0.14em]",
              subColor,
            )}
          >
            MyCareer
          </span>
        </div>
      )}
    </Link>
  );
}
