import { describe, expect, it } from "vitest";
import { buildTreeRows, getParentOptionRows } from "./tree";

type Node = { id: number; parentId: number | null; name: string };

const NODES: Node[] = [
  { id: 1, parentId: null, name: "Narzędzia" },
  { id: 2, parentId: 1, name: "Elektronarzędzia" },
  { id: 3, parentId: 2, name: "Wiertarki" },
  { id: 4, parentId: null, name: "Elektronika" },
  { id: 5, parentId: 1, name: "Ręczne" },
];

describe("buildTreeRows", () => {
  it("orders parents before their children, siblings by name, with depth", () => {
    const treeRows = buildTreeRows(NODES, (node) => node.name);

    expect(treeRows.map((treeRow) => [treeRow.record.name, treeRow.depth])).toEqual([
      ["Elektronika", 0],
      ["Narzędzia", 0],
      ["Elektronarzędzia", 1],
      ["Wiertarki", 2],
      ["Ręczne", 1],
    ]);
  });

  it("treats records with a missing parent as roots", () => {
    const treeRows = buildTreeRows([{ id: 9, parentId: 99, name: "Sierota" }], (node) => node.name);

    expect(treeRows).toEqual([{ record: { id: 9, parentId: 99, name: "Sierota" }, depth: 0 }]);
  });
});

describe("getParentOptionRows", () => {
  it("excludes the edited record and its descendants", () => {
    const optionNames = getParentOptionRows(NODES, (node) => node.name, 2).map((treeRow) => treeRow.record.name);

    expect(optionNames).toEqual(["Elektronika", "Narzędzia", "Ręczne"]);
  });

  it("keeps every record when creating", () => {
    expect(getParentOptionRows(NODES, (node) => node.name, undefined)).toHaveLength(5);
  });
});
