import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: Props) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition duration-150 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f6ef7]/40",
        variant === "primary" &&
          "bg-[#4f6ef7] text-white hover:bg-[#3d5ce8]",
        variant === "secondary" &&
          "border border-[#e6eaf2] bg-white text-[#0f172a] hover:bg-[#f7f9fc]",
        variant === "ghost" &&
          "bg-transparent text-[#334155] hover:bg-[#f1f5f9]",
        variant === "danger" &&
          "border border-red-200 bg-white text-[#b91c1c] hover:bg-red-50",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-11 px-5 text-sm",
        className
      )}
      {...props}
    />
  );
}
