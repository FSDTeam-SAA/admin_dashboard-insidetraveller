const ALLOWED_TAGS = new Set([
  "B", "STRONG", "I", "EM", "U", "P", "DIV", "BR", "UL", "OL", "LI", "H3", "SPAN", "HR",
]);
const ALIGNMENTS = ["left", "right", "center", "justify"];

/** Keeps only the formatting the editor can produce. */
export const sanitizeHtml = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.body.querySelectorAll("script,style,iframe,object").forEach((el) => el.remove());
  Array.from(doc.body.querySelectorAll<HTMLElement>("*")).forEach((el) => {
    if (!ALLOWED_TAGS.has(el.tagName)) {
      el.replaceWith(...Array.from(el.childNodes));
      return;
    }
    const align = el.style.textAlign;
    Array.from(el.attributes).forEach((attr) => el.removeAttribute(attr.name));
    if (ALIGNMENTS.includes(align)) el.style.textAlign = align;
  });
  return doc.body.innerHTML;
};

/** Text saved before the editor produced HTML is plain text with line breaks. */
export const toEditorHtml = (value: string) => {
  if (/<\/?[a-z][^>]*>/i.test(value)) return sanitizeHtml(value);
  const el = document.createElement("div");
  el.textContent = value;
  return el.innerHTML.replace(/\n/g, "<br>");
};

export const plainTextLength = (html: string) =>
  html.replace(/<[^>]*>/g, "").replace(/&(#\d+|\w+);/g, " ").length;
