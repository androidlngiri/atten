"use client";
import { useRouter } from "next/navigation";

/**
 * A table row that opens a page when it is clicked, and when it has focus
 * and the user presses Enter or Space. Put a real <Link> in the first cell too,
 * so the row is reachable by keyboard and by "open in new tab".
 */
export default function RowLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      className="cursor-pointer transition-colors hover:bg-slate-50 focus-visible:bg-slate-50"
      tabIndex={0}
      role="link"
      aria-label={`Open ${href}`}
      onClick={() => router.push(href)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(href);
        }
      }}
    >
      {children}
    </tr>
  );
}
