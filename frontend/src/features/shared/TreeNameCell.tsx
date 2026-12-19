import type { ReactNode } from "react";

// Table cell content indented by its depth in a tree.
export function TreeNameCell({ depth, children }: { depth: number; children: ReactNode }) {
  return <span style={{ display: "block", paddingLeft: `${depth * 1.5}rem` }}>{children}</span>;
}
