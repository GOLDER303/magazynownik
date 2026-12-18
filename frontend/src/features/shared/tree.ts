export type TreeRecord = { id: number; parentId: number | null };

export type TreeRow<TRecord extends TreeRecord> = {
  record: TRecord;
  depth: number;
};

const polishCollator = new Intl.Collator("pl-PL", { sensitivity: "base", numeric: true });

// Flat rows ordered parent first, siblings by label, with each row's depth. Records with an unknown parent become roots.
export function buildTreeRows<TRecord extends TreeRecord>(
  records: TRecord[],
  getLabel: (record: TRecord) => string,
): TreeRow<TRecord>[] {
  const knownIds = new Set(records.map((record) => record.id));
  const childrenByParentId = new Map<number | null, TRecord[]>();
  for (const record of records) {
    const parentKey = record.parentId !== null && knownIds.has(record.parentId) ? record.parentId : null;
    childrenByParentId.set(parentKey, [...(childrenByParentId.get(parentKey) ?? []), record]);
  }

  const treeRows: TreeRow<TRecord>[] = [];
  const visitedIds = new Set<number>();
  // Appends the children of one parent depth first.
  function appendChildren(parentKey: number | null, depth: number) {
    const sortedChildren = [...(childrenByParentId.get(parentKey) ?? [])].sort((leftRecord, rightRecord) =>
      polishCollator.compare(getLabel(leftRecord), getLabel(rightRecord)),
    );
    for (const child of sortedChildren) {
      if (visitedIds.has(child.id)) continue;
      visitedIds.add(child.id);
      treeRows.push({ record: child, depth });
      appendChildren(child.id, depth + 1);
    }
  }
  appendChildren(null, 0);
  return treeRows;
}

// Tree rows a record may be moved under: everything except itself and its descendants.
export function getParentOptionRows<TRecord extends TreeRecord>(
  records: TRecord[],
  getLabel: (record: TRecord) => string,
  editedRecordId: number | undefined,
): TreeRow<TRecord>[] {
  const treeRows = buildTreeRows(records, getLabel);
  if (editedRecordId === undefined) return treeRows;
  const editedRowIndex = treeRows.findIndex((treeRow) => treeRow.record.id === editedRecordId);
  if (editedRowIndex === -1) return treeRows;
  const editedDepth = treeRows[editedRowIndex].depth;
  let subtreeEndIndex = editedRowIndex + 1;
  while (subtreeEndIndex < treeRows.length && treeRows[subtreeEndIndex].depth > editedDepth) subtreeEndIndex += 1;
  return [...treeRows.slice(0, editedRowIndex), ...treeRows.slice(subtreeEndIndex)];
}

// Option label indented by two non-breaking spaces per depth level.
export function getIndentedLabel(name: string, depth: number): string {
  return `${"\u00a0\u00a0".repeat(depth)}${name}`;
}

// Ids of the record and every record below it.
export function getSubtreeIds<TRecord extends TreeRecord>(records: TRecord[], rootId: number): Set<number> {
  const subtreeIds = new Set([rootId]);
  const pendingIds = [rootId];
  while (pendingIds.length > 0) {
    const parentId = pendingIds.pop();
    for (const record of records) {
      if (record.parentId !== parentId || subtreeIds.has(record.id)) continue;
      subtreeIds.add(record.id);
      pendingIds.push(record.id);
    }
  }
  return subtreeIds;
}
