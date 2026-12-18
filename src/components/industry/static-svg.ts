import { Fragment, isValidElement, type ReactNode } from "react";

// Serializes a purely presentational SVG element tree (host elements and
// plain function components, no hooks, no context) to a markup string. The
// industry illustrations are hundreds of decorative nodes; shipping them as
// dangerouslySetInnerHTML means React never has to hydrate them, which keeps
// the page's main thread free during load. Server-side only.

const ATTR: Record<string, string> = {
  className: "class",
  htmlFor: "for",
  xlinkHref: "xlink:href",
};
// SVG attributes that keep their camelCase spelling.
const KEEP = new Set(["viewBox", "preserveAspectRatio", "pathLength", "patternUnits", "patternTransform", "gradientUnits", "stdDeviation"]);

function attrName(k: string): string {
  if (ATTR[k]) return ATTR[k];
  if (KEEP.has(k) || k.startsWith("aria-") || k.startsWith("data-")) return k;
  return k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function styleString(style: Record<string, string | number>): string {
  return Object.entries(style)
    .map(([k, v]) => `${k.startsWith("--") ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`)
    .join(";");
}

export function svgMarkup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(svgMarkup).join("");
  if (!isValidElement(node)) return "";
  const { type } = node;
  const props = node.props as Record<string, unknown> & { children?: ReactNode };
  if (type === Fragment) return svgMarkup(props.children);
  if (typeof type === "function") return svgMarkup((type as (p: unknown) => ReactNode)(props));
  if (typeof type !== "string") throw new Error("svgMarkup: unsupported element type");
  let attrs = "";
  for (const [k, v] of Object.entries(props)) {
    if (k === "children" || v === undefined || v === null || v === false) continue;
    if (k === "style") {
      attrs += ` style="${esc(styleString(v as Record<string, string | number>))}"`;
      continue;
    }
    attrs += ` ${attrName(k)}="${esc(String(v))}"`;
  }
  return `<${type}${attrs}>${svgMarkup(props.children)}</${type}>`;
}
