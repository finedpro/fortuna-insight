/**
 * Copies text to the clipboard. Tries the modern Clipboard API first and
 * falls back to a hidden textarea + execCommand("copy"), which still works
 * in in-app browsers (X, Telegram, Instagram) and older webviews where the
 * Clipboard API is missing or blocked. Returns whether anything was copied;
 * never throws.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }

  try {
    if (typeof document === "undefined" || typeof document.execCommand !== "function") return false;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    // Off-screen but still selectable; font-size 16px stops iOS from zooming the page.
    textarea.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0;font-size:16px;";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
