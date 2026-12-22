// The home's hero board: one Board drawn by `mount`, its look the board's `data-skin` styles
// (`src/styles/skins.css`), chosen above it. Doing holds 3 cards (`canMove`); each list's header
// counts its cards.
import { Board } from "@list-picker/core";
import { mount } from "@list-picker/vanilla";

type List = { id: string; title: string };
type Card = { id: string; text: string; tag: string };

const LIMIT = 3;
const board = new Board<List, Card>();
board.addList({ id: "todo", title: "To do" }, null);
board.addList({ id: "doing", title: "Doing" }, null);
board.addList({ id: "done", title: "Done" }, null);
board.addCard("todo", { id: "a", text: "Sketch the onboarding flow", tag: "design" }, null);
board.addCard("todo", { id: "b", text: "Write the release notes", tag: "docs" }, null);
board.addCard("todo", { id: "c", text: "Fix the date picker on Safari", tag: "bug" }, null);
board.addCard("doing", { id: "d", text: "Move cards with the keyboard", tag: "a11y" }, null);
board.addCard("doing", { id: "e", text: "Profile the drag on a long list", tag: "perf" }, null);
board.addCard("done", { id: "f", text: "Model lists as linked lists", tag: "core" }, null);

/** An element of the given tag and class, with its text. */
function element(tag: string, className: string, text = ""): HTMLElement {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  return made;
}

const counts = new Map<string, HTMLElement>();
function showCounts() {
  for (const [id, count] of counts) {
    const n = [...board.cards(id)].length;
    count.textContent = id === "doing" ? `${n}/${LIMIT}` : String(n);
  }
}

const root = document.getElementById("hero-board");
if (root) {
  mount(
    root,
    board,
    {
      renderList(list) {
        const head = element("header", "hb-head");
        head.setAttribute("aria-label", list.title);
        const count = element("span", "hb-count");
        counts.set(list.id, count);
        head.append(element("h3", "hb-title", list.title), count);
        return head;
      },
      renderCard(card) {
        // Styled by its class, which the Clone keeps (the engine takes `data-lp-card` off it).
        const made = element("article", "hb-card");
        made.setAttribute("aria-label", card.text);
        made.append(element("span", "hb-tag", card.tag), element("p", "hb-text", card.text));
        return made;
      },
    },
    {
      canMove: ({ kind, id, toListId }) =>
        kind === "list" ||
        toListId !== "doing" ||
        board.listOf(id)?.id === "doing" ||
        [...board.cards("doing")].length < LIMIT,
    },
  );
  showCounts();
  board.on("change", showCounts);

  // The skin chooser changes only the board's `data-skin`: the Board and its elements stay. A
  // browser restores the checked radio on coming back after this script ran, before `pageshow`.
  const skins = document.querySelectorAll<HTMLInputElement>("input[name=skin]");
  const showSkin = () => {
    root.dataset.skin = [...skins].find((input) => input.checked)?.value ?? "cards";
  };
  for (const input of skins) input.addEventListener("change", showSkin);
  addEventListener("pageshow", showSkin);
}
