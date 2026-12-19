import { describe, expect, it } from "vitest";
import { buildTreeRows, getIndentedLabel, getParentOptionRows, getSubtreeIds } from "./tree";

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

describe("getIndentedLabel", () => {
  it("returns the plain name at depth 0", () => {
    expect(getIndentedLabel("Narzędzia", 0)).toBe("Narzędzia");
  });

  it("prefixes non-collapsing spaces per depth level", () => {
    expect(getIndentedLabel("Wiertarki", 2)).toBe("\u00a0\u00a0\u00a0\u00a0Wiertarki");
  });
});

describe("getSubtreeIds", () => {
  it("returns the record and all its descendants", () => {
    expect([...getSubtreeIds(NODES, 1)].sort()).toEqual([1, 2, 3, 5]);
    expect([...getSubtreeIds(NODES, 3)]).toEqual([3]);
  });

  it("survives a cycle", () => {
    const cyclicNodes = [
      { id: 1, parentId: 2 },
      { id: 2, parentId: 1 },
    ];

    expect([...getSubtreeIds(cyclicNodes, 1)].sort()).toEqual([1, 2]);
  });
});
