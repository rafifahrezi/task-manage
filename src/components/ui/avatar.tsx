import { cn } from "@/lib/utils";

const tones = ["bg-[#476a62]", "bg-[#6e6459]", "bg-[#4a5f86]", "bg-[#7a5560]"] as const;

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const tone = tones[name.charCodeAt(0) % tones.length];
  return (
    <span
      title={name}
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold text-[#f4f4f5]",
        size === "sm" ? "h-5 w-5 text-[8px]" : "h-6 w-6 text-[9px]",
        tone,
      )}
    >
      {initials}
    </span>
  );
}

export function AvatarStack({ names }: { names: string[] }) {
  return (
    <div className="flex -space-x-1.5">
      {names.map((name) => (
        <span key={name} className="rounded-full ring-2 ring-[#17171a]">
          <Avatar name={name} size="sm" />
        </span>
      ))}
    </div>
  );
}
