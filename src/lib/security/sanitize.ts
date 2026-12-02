import sanitizeHtml from "sanitize-html";

const ALLOWED_IFRAME_HOSTS = new Set([
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
]);

export function sanitizeArticleHtml(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      "p",
      "br",
      "b",
      "strong",
      "i",
      "em",
      "u",
      "s",
      "blockquote",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "figure",
      "figcaption",
      "hr",
      "iframe",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: [
        "src",
        "title",
        "width",
        "height",
        "allow",
        "allowfullscreen",
        "loading",
      ],
    },
    allowedSchemes: ["http", "https"],
    allowedSchemesByTag: {
      a: ["http", "https", "mailto", "tel"],
      img: ["http", "https"],
      iframe: ["https"],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? "";
        const isExternal = href.startsWith("http://") || href.startsWith("https://");
        return {
          tagName,
          attribs: {
            ...attribs,
            ...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {}),
          },
        };
      },
      iframe: (tagName, attribs): sanitizeHtml.Tag => {
        const src = attribs.src ?? "";
        try {
          const parsed = new URL(src);
          if (!ALLOWED_IFRAME_HOSTS.has(parsed.hostname)) {
            return { tagName: "p", attribs: {} as Record<string, string>, text: "" };
          }
        } catch {
          return { tagName: "p", attribs: {} as Record<string, string>, text: "" };
        }
        return {
          tagName,
          attribs: {
            src: attribs.src ?? "",
            title: attribs.title ?? "Embedded media",
            loading: "lazy",
            allow:
              "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
            allowfullscreen: "true",
          },
        };
      },
    },
  });
}

export function stripHtmlToText(html: string): string {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}

export type UrlSafetyResult =
  | { ok: true; status: "VALID"; normalized: string }
  | { ok: true; status: "PLACEHOLDER_FLAGGED"; normalized: string; reason: string }
  | { ok: false; status: "UNSAFE_REJECTED"; reason: string };

export function validateDestinationUrl(
  rawUrl: string | null | undefined,
  options?: { allowRelative?: boolean }
): UrlSafetyResult {
  const val = (rawUrl ?? "").trim();
  if (!val || val === "#") {
    return {
      ok: true,
      status: "PLACEHOLDER_FLAGGED",
      normalized: val || "#",
      reason: "Empty or '#' placeholder URL cannot be activated publicly",
    };
  }

  const lower = val.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:")
  ) {
    return {
      ok: false,
      status: "UNSAFE_REJECTED",
      reason: "Unsafe URL scheme rejected",
    };
  }

  if (options?.allowRelative && val.startsWith("/") && !val.startsWith("//")) {
    return { ok: true, status: "VALID", normalized: val };
  }

  try {
    const parsed = new URL(val);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        status: "UNSAFE_REJECTED",
        reason: `Unsupported protocol: ${parsed.protocol}`,
      };
    }
    if (
      parsed.hostname === "example.com" ||
      parsed.hostname === "www.example.com" ||
      parsed.hostname.endsWith(".example.com")
    ) {
      return {
        ok: true,
        status: "PLACEHOLDER_FLAGGED",
        normalized: parsed.toString(),
        reason: "Placeholder example.com domain flagged; cannot activate",
      };
    }
    return { ok: true, status: "VALID", normalized: parsed.toString() };
  } catch {
    if (val.startsWith("/") && !val.startsWith("//")) {
      return { ok: true, status: "VALID", normalized: val };
    }
    return {
      ok: false,
      status: "UNSAFE_REJECTED",
      reason: "Malformed URL",
    };
  }
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts.length >= 2 && ["embed", "shorts", "live", "v"].includes(parts[0] ?? "")) {
        const id = parts[1];
        return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}
