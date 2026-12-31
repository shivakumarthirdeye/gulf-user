export function installNumberInputGuard(document) {
  const preventExponent = (event) => {
    const input = event.target;
    if (
      input?.tagName !== "INPUT" ||
      input.type !== "number" ||
      input.disabled ||
      input.readOnly
    )
      return;

    let text;
    if (event.type === "keydown") {
      // Preserve shortcuts such as Ctrl/Cmd+E and IME composition.
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
        return;
      if (event.key !== "e" && event.key !== "E") return;
      text = event.key;
    } else if (event.type === "paste") {
      text = event.clipboardData?.getData("text/plain");
    } else {
      text = event.data ?? event.dataTransfer?.getData("text/plain");
    }

    // Reject the whole insertion: stripping 'e' would change 1e3 into 13.
    if (/[eE]/.test(text || "")) event.preventDefault();
  };

  const events = ["keydown", "beforeinput", "paste", "drop"];
  const options = { capture: true };
  events.forEach((type) => document.addEventListener(type, preventExponent, options));
  return () => {
    events.forEach((type) =>
      document.removeEventListener(type, preventExponent, options),
    );
  };
}
