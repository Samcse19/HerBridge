// Leaves the app at once: clears temporary data and opens the recipe page.
export function quickExit() {
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
  try { sessionStorage.clear(); } catch { /* ignore */ }
  location.replace("/recipes.html");
}