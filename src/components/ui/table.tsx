"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: "start" | "end";
  className?: string;
  hideBelow?: "lg" | "xl";
}

/**
 * Data table for tablet/desktop; on phones it renders `mobile(row)` as a list instead,
 * because wide tables do not work at 390px.
 */
export function DataTable<T>({ rows, columns, rowKey, href, mobile, empty, className, dense }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; href?: (r: T) => string | undefined; mobile: (r: T) => ReactNode; empty?: ReactNode; className?: string; dense?: boolean }) {
  const router = useRouter();
  if (!rows.length) return <>{empty}</>;
  return (
    <div className={cn("overflow-hidden rounded-card border border-line/70 bg-card", className)}>
      <div className="divide-y divide-line/80 md:hidden">{rows.map((r) => <div key={rowKey(r)}>{mobile(r)}</div>)}</div>
      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="bg-page/70 text-[12.5px] text-ink-2">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn("px-4 py-2.5 font-semibold", c.align === "end" ? "text-end" : "text-start", c.hideBelow === "lg" && "hidden lg:table-cell", c.hideBelow === "xl" && "hidden xl:table-cell", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/80">
          {rows.map((r) => {
            const h = href?.(r);
            return (
              <tr
                key={rowKey(r)}
                onClick={h ? () => router.push(h) : undefined}
                onKeyDown={h ? (e) => e.key === "Enter" && router.push(h) : undefined}
                tabIndex={h ? 0 : undefined}
                className={cn(h && "cursor-pointer hover:bg-page/60 focus-visible:bg-page")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4", dense ? "py-2" : "py-3", c.align === "end" ? "num text-end" : "text-start", c.hideBelow === "lg" && "hidden lg:table-cell", c.hideBelow === "xl" && "hidden xl:table-cell", c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
