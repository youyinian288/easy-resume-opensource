import { Extension } from "@tiptap/core";

export const SpacePreserver = Extension.create({
  name: "betterSpace",
  addKeyboardShortcuts() {
    return {
      Space: ({ editor }) => {
        const { $from } = editor.state.selection;
        const tailChar = $from.nodeBefore?.text?.slice(-1);
        if (tailChar !== " ") {
          return false;
        }
        editor.view.dispatch(editor.view.state.tr.insertText("\u00A0"));
        return true;
      },
    };
  },
});
