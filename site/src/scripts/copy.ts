// Every code block's copy button (`.code-block > .copy`, beside its `<pre>`): copies its code, says "Copied" to screen readers,
// and shows it for a moment.
const status = document.getElementById("copied");
for (const button of document.querySelectorAll<HTMLButtonElement>(".code-block > .copy")) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  button.addEventListener("click", async () => {
    const code = button.parentElement?.querySelector("code")?.textContent ?? "";
    try {
      // A command as shown; a file whole, to its last line.
      await navigator.clipboard.writeText(button.closest(".install") ? code.trim() : code);
    } catch {
      return; // no clipboard here: the code stays selectable by hand
    }
    clearTimeout(timer);
    button.dataset.copied = "";
    button.textContent = "Copied";
    // Emptied, then set: a second copy is announced too.
    if (status) status.textContent = "";
    setTimeout(() => {
      if (status) status.textContent = "Copied";
    }, 50);
    timer = setTimeout(() => {
      delete button.dataset.copied;
      button.textContent = "Copy";
      if (status) status.textContent = "";
    }, 1500);
  });
}

// A module, so its names stay its own: tsc reads a file with no import or export as a global
// script, where `status` is `window.status`.
export {};
