import type { Editor } from "@tiptap/core";

export interface OrderedListNumberingInfo {
  pos: number;
  start: number;
  nextStart: number | null;
}

export function getOrderedListNumbering(
  editor: Editor
): OrderedListNumberingInfo | null {
  const { $from, $to } = editor.state.selection;

  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const node = $from.node(depth);
    if (node.type.name !== "orderedList") {
      continue;
    }

    const pos = $from.before(depth);
    if ($to.depth < depth || $to.before(depth) !== pos) {
      return null;
    }

    const parent = $from.node(depth - 1);
    const currentIndex = $from.index(depth - 1);
    let nextStart: number | null = null;

    for (let idx = currentIndex - 1; idx >= 0; idx -= 1) {
      const sibling = parent.child(idx);
      if (sibling.type.name === "orderedList") {
        nextStart = Number(sibling.attrs.start ?? 1) + sibling.childCount;
        break;
      }
    }

    return {
      pos,
      start: Number(node.attrs.start ?? 1),
      nextStart,
    };
  }

  return null;
}

export function setOrderedListNumbering(
  editor: Editor,
  mode: "continue" | "restart"
): boolean {
  const info = getOrderedListNumbering(editor);
  if (!info || (mode === "continue" && info.nextStart === null)) {
    return false;
  }

  const targetStart = mode === "continue" ? info.nextStart : 1;
  return editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const node = tr.doc.nodeAt(info.pos);
      if (!node || node.type.name !== "orderedList") {
        return false;
      }
      tr.setNodeMarkup(info.pos, undefined, { ...node.attrs, start: targetStart });
      return true;
    })
    .run();
}
