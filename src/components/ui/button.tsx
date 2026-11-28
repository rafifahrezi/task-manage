import { cn } from "@/lib/utils";

export function Button({
  variant = "secondary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-accent text-accent-foreground hover:brightness-110",
        variant === "secondary" && "border border-hairline text-secondary hover:border-hairline-hover hover:text-primary",
        variant === "ghost" && "text-muted hover:bg-[#1b1b20] hover:text-primary",
        variant === "danger" && "bg-danger text-[#1a0d0d] hover:brightness-110",
        className,
      )}
    />
  );
}
