const sanitizeHtml = require("sanitize-html");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function sanitizeRichText(value) {
  if (typeof value !== "string") return value;
  return sanitizeHtml(value, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "strike", "blockquote",
      "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "code", "a", "span", "sub", "sup"],
    allowedAttributes: { a: ["href", "title", "rel"], "*": ["class"] },
    allowedClasses: { "*": ["ql-align-center", "ql-align-right", "ql-align-justify", "ql-direction-rtl", "ql-indent-*"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }) }
  });
}

module.exports = { escapeHtml, sanitizeRichText };
