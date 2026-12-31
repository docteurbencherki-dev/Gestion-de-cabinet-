import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export interface GeneratePdfOptions {
  title?: string;
  format?: "a4" | "a5";
  orientation?: "portrait" | "landscape";
  filename?: string;
}

/**
 * Accurately converts OKLCH color strings to standard rgb(r, g, b) or rgba(r, g, b, a).
 * This completely prevents the runtime crash:
 * "Attempting to parse an unsupported color function 'oklch'" when html2canvas parses
 * Tailwind CSS v4 color tokens.
 */
export function oklchToRgb(colorStr: string): string {
  const match = colorStr.match(/oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/i);
  if (!match) return "rgb(15, 23, 42)";

  const lStr = match[1];
  const cStr = match[2];
  const hStr = match[3];
  const aStr = match[4];

  const l = lStr.endsWith("%") ? parseFloat(lStr) / 100 : parseFloat(lStr);
  const c = parseFloat(cStr);
  const h = parseFloat(hStr);
  let a = 1;
  if (aStr) {
    a = aStr.endsWith("%") ? parseFloat(aStr) / 100 : parseFloat(aStr);
  }

  // Convert hue to radians
  const hr = (h * Math.PI) / 180;
  const a_ = c * Math.cos(hr);
  const b_ = c * Math.sin(hr);

  // Convert OKLab to LMS
  const l_ = l + 0.3963377774 * a_ + 0.2158037573 * b_;
  const m_ = l - 0.1055613458 * a_ - 0.0638541728 * b_;
  const s_ = l - 0.0894841775 * a_ - 1.2914855480 * b_;

  const L = l_ * l_ * l_;
  const M = m_ * m_ * m_;
  const S = s_ * s_ * s_;

  // Linear LMS to linear sRGB
  const r = +4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S;
  const g = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S;
  const b = -0.0041960863 * L - 0.7034186147 * M + 1.7076147010 * S;

  const toSrgb = (x: number) => {
    const clamped = Math.max(0, Math.min(1, x));
    return clamped <= 0.0031308
      ? Math.round(clamped * 12.92 * 255)
      : Math.round((1.055 * Math.pow(clamped, 1 / 2.4) - 0.055) * 255);
  };

  const R = toSrgb(r);
  const G = toSrgb(g);
  const B = toSrgb(b);

  return a < 1 ? `rgba(${R}, ${G}, ${B}, ${a})` : `rgb(${R}, ${G}, ${B})`;
}

/**
 * Sanitizes CSS strings by replacing modern unsupported color functions (oklch, oklab, lch, lab)
 * with valid sRGB values so html2canvas never encounters unsupported color functions.
 */
export function convertUnsupportedColors(str: string): string {
  if (typeof str !== "string") return str;
  if (!str.includes("oklch") && !str.includes("oklab") && !str.includes("lch") && !str.includes("lab")) {
    return str;
  }
  return str
    .replace(/oklch\([^)]+\)/gi, (m) => oklchToRgb(m))
    .replace(/oklab\([^)]+\)/gi, "rgb(15, 23, 42)")
    .replace(/lch\([^)]+\)/gi, "rgb(15, 23, 42)")
    .replace(/lab\([^)]+\)/gi, "rgb(15, 23, 42)");
}

function createStyleProxy(style: CSSStyleDeclaration): CSSStyleDeclaration {
  if (!style) return style;
  return new Proxy(style, {
    get(target, prop) {
      try {
        const val = (target as any)[prop];
        if (typeof val === "function") {
          return function (...args: any[]) {
            const result = val.apply(target, args);
            if (typeof result === "string") {
              return convertUnsupportedColors(result);
            }
            return result;
          };
        }
        if (typeof val === "string") {
          return convertUnsupportedColors(val);
        }
        return val;
      } catch {
        return undefined;
      }
    },
  });
}

/**
 * Generates a high-resolution PDF Blob from a printable DOM element.
 * Renders at exact A5 (148mm x 210mm) or A4 dimensions so that the document
 * fills 100% of the page with zero blank margins or truncated layout.
 */
export const generatePdfFromElement = async (
  elementId: string,
  options?: GeneratePdfOptions
): Promise<{ blob: Blob; url: string; filename: string; previewImageUrl: string; base64?: string } | null> => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`[pdfUtils] Element with id ${elementId} not found`);
    return null;
  }

  const format = options?.format || "a5";
  const orientation = options?.orientation || "portrait";
  const title = options?.title || "Document";
  const filename = options?.filename || `${title.toLowerCase().replace(/[^a-z0-9]/gi, "_")}_${Date.now()}.pdf`;

  // Standard dimensions in mm
  const pdfWidth = format === "a4" ? (orientation === "portrait" ? 210 : 297) : (orientation === "portrait" ? 148 : 210);
  const pdfHeight = format === "a4" ? (orientation === "portrait" ? 297 : 210) : (orientation === "portrait" ? 210 : 148);

  // Exact target layout in CSS pixels (at standard 96 DPI: 1mm = 3.7795275591px)
  const targetWidthPx = Math.round(pdfWidth * 3.7795275591);
  const targetHeightPx = Math.round(pdfHeight * 3.7795275591);

  // Container positioned at 0,0 but under visible page (z-index -99999) with opacity 1
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "0";
  container.style.top = "0";
  container.style.width = `${targetWidthPx}px`;
  container.style.height = `${targetHeightPx}px`;
  container.style.zIndex = "-99999";
  container.style.background = "#ffffff";
  container.style.opacity = "1";
  container.style.visibility = "visible";
  container.style.pointerEvents = "none";
  container.style.overflow = "hidden";
  container.style.margin = "0";
  container.style.padding = "0";

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.transform = "none";
  clone.style.margin = "0";
  clone.style.boxShadow = "none";
  clone.style.border = "none";
  clone.style.opacity = "1";
  clone.style.visibility = "visible";
  clone.style.width = `${targetWidthPx}px`;
  clone.style.minWidth = `${targetWidthPx}px`;
  clone.style.maxWidth = `${targetWidthPx}px`;
  clone.style.height = `${targetHeightPx}px`;
  clone.style.minHeight = `${targetHeightPx}px`;
  clone.style.maxHeight = `${targetHeightPx}px`;
  clone.style.position = "relative";
  clone.style.boxSizing = "border-box";
  clone.style.display = "flex";
  clone.style.flexDirection = "column";
  clone.style.justifyContent = "space-between";
  clone.style.backgroundColor = "#ffffff";
  clone.style.overflow = "hidden";

  // Remove elements that should not appear on the final printed page
  clone.querySelectorAll('.no-print, [class*="print:hidden"]').forEach((el) => {
    el.remove();
  });

  // Remove any artificial fixed cm min-heights from preview that cause page overflow in A5
  clone.querySelectorAll('[style*="minHeight"], [style*="min-height"]').forEach((el) => {
    (el as HTMLElement).style.minHeight = "0";
  });
  clone.querySelectorAll('[class*="min-h-"]').forEach((el) => {
    (el as HTMLElement).style.minHeight = "0";
  });

  // Replace interactive inputs/textareas with static, crisp text elements
  const origInputs = element.querySelectorAll("input, textarea");
  const cloneInputs = clone.querySelectorAll("input, textarea");
  origInputs.forEach((orig, idx) => {
    const cl = cloneInputs[idx];
    if (!cl) return;
    if (orig instanceof HTMLInputElement) {
      const val = orig.value || "";
      const span = document.createElement("span");
      span.textContent = val;
      span.className = (cl.className || "")
        .replace(/\btruncate\b/g, "")
        .replace(/\boverflow-hidden\b/g, "")
        .replace(/\bmin-w-0\b/g, "");
      span.style.display = "inline-block";
      span.style.overflow = "visible";
      span.style.lineHeight = "1.5";
      span.style.paddingTop = "2px";
      span.style.paddingBottom = "3px";
      span.style.verticalAlign = "middle";

      const isTitle =
        cl.className?.includes("BA2343") ||
        cl.className?.includes("doc-title") ||
        orig.title?.toLowerCase().includes("titre") ||
        orig.placeholder?.toLowerCase().includes("titre") ||
        (val && val.toUpperCase() === val && val.length > 5);

      const clEl = cl as HTMLElement;
      if (clEl.style?.color) {
        span.style.color = clEl.style.color;
      } else if (isTitle) {
        span.style.color = "#BA2343";
      } else {
        span.style.color = "#000000";
      }

      if (clEl.style?.borderBottomColor) {
        span.style.borderBottomColor = clEl.style.borderBottomColor;
      } else if (isTitle) {
        span.style.borderBottomColor = "#fecdd3";
      }

      span.style.wordBreak = "break-word";
      span.style.overflowWrap = "break-word";
      span.style.whiteSpace = "normal";
      span.style.unicodeBidi = "plaintext";
      span.style.background = "transparent";
      span.style.outline = "none";
      if (orig.offsetWidth > 0) {
        span.style.minWidth = `${Math.min(orig.offsetWidth, 400)}px`;
      }
      cl.parentNode?.replaceChild(span, cl);
    } else if (orig instanceof HTMLTextAreaElement) {
      const val = orig.value || "";
      const div = document.createElement("div");
      div.textContent = val;
      div.className = (cl.className || "").replace(/\bmin-h-[^\s]+/g, "");
      div.style.display = "block";
      div.style.width = "100%";
      div.style.color = "#0f172a";
      div.style.whiteSpace = "pre-wrap";
      div.style.wordBreak = "break-word";
      div.style.overflowWrap = "break-word";
      div.style.unicodeBidi = "plaintext";
      div.style.minHeight = "0px";
      div.style.height = "auto";
      div.style.background = "transparent";
      div.style.border = "none";
      cl.parentNode?.replaceChild(div, cl);
    }
  });

  // Lock footer to the bottom of the page - lifted slightly (10px) so phone numbers and details are never truncated
  const footerEl = clone.querySelector<HTMLElement>('.doc-footer-container, [data-doc-footer="true"], .doc-footer-wrapper');
  if (footerEl) {
    footerEl.style.position = "absolute";
    footerEl.style.bottom = "10px"; // Lifted slightly as requested so phone numbers are fully visible
    footerEl.style.left = "0";
    footerEl.style.right = "0";
    footerEl.style.width = "100%";
    footerEl.style.margin = "0";
    footerEl.style.zIndex = "20";

    // Ensure footer text is pure black as requested
    footerEl.style.color = "#000000";
    footerEl.querySelectorAll<HTMLElement>("p, span, div").forEach((t) => {
      t.style.color = "#000000";
    });
  }

  // Ensure inner content container stretches and does not overlap the locked footer
  const mainContentContainer = clone.querySelector<HTMLElement>(':scope > div:not(.doc-header-container):not(.doc-footer-container):not(.border-b-2):not(.border-t-2)');
  if (mainContentContainer) {
    mainContentContainer.style.display = "flex";
    mainContentContainer.style.flexDirection = "column";
    mainContentContainer.style.flex = "1 1 auto";
    mainContentContainer.style.minHeight = "0";
    mainContentContainer.style.width = "100%";
    mainContentContainer.style.boxSizing = "border-box";
    if (footerEl) {
      const footerH = footerEl.offsetHeight || 60;
      mainContentContainer.style.paddingBottom = `${footerH + 18}px`;
    }
  }

  container.appendChild(clone);
  document.body.appendChild(container);

  // Intercept window.getComputedStyle to ensure no oklch colors ever reach html2canvas
  const originalGetComputedStyle = window.getComputedStyle;
  window.getComputedStyle = function (elt: Element, pseudoElt?: string | null): CSSStyleDeclaration {
    const declaration = originalGetComputedStyle.call(window, elt, pseudoElt);
    return createStyleProxy(declaration);
  };

  try {
    // Wait for header/footer images to be fully loaded
    const images = Array.from(clone.getElementsByTagName("img"));
    await Promise.all(
      images.map(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalHeight > 0) resolve(true);
            else {
              img.onload = () => resolve(true);
              img.onerror = () => resolve(true);
            }
          })
      )
    );

    // Render using html2canvas with scale 2 for crisp vector-like typography
    const canvas = await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: targetWidthPx,
      height: targetHeightPx,
      windowWidth: targetWidthPx,
      windowHeight: targetHeightPx,
      onclone: (clonedDoc: Document, clonedEl: HTMLElement) => {
        // Also proxy getComputedStyle inside the cloned document context
        if (clonedDoc.defaultView) {
          const origClonedGCS = clonedDoc.defaultView.getComputedStyle;
          clonedDoc.defaultView.getComputedStyle = function (elt: Element, pseudo?: string | null) {
            const dec = origClonedGCS.call(clonedDoc.defaultView, elt, pseudo);
            return createStyleProxy(dec);
          };
        }

        // Add style override to remove box-shadows, prevent clipping, and convert modern color variables
        const styleEl = clonedDoc.createElement("style");
        styleEl.textContent = `
          * {
            box-shadow: none !important;
            text-shadow: none !important;
          }
          .truncate {
            overflow: visible !important;
            text-overflow: clip !important;
            white-space: normal !important;
          }
          span, p, div, input, textarea {
            overflow: visible !important;
          }
          .flex-1 {
            overflow: visible !important;
          }
        `;
        clonedDoc.head.appendChild(styleEl);

        // Sanitize inline styles on all cloned nodes
        const allCloned = clonedEl.querySelectorAll<HTMLElement>("*");
        allCloned.forEach((node) => {
          node.style.boxShadow = "none";
          node.style.textShadow = "none";
          if (node.classList.contains("truncate")) {
            node.classList.remove("truncate");
            node.style.overflow = "visible";
            node.style.textOverflow = "clip";
          }
          if (
            node.style.overflow === "hidden" &&
            node !== clonedEl &&
            !node.classList.contains("doc-header-container") &&
            !node.classList.contains("doc-footer-container")
          ) {
            node.style.overflow = "visible";
          }
          if (node.style.color && node.style.color.includes("oklch")) {
            node.style.color = convertUnsupportedColors(node.style.color);
          }
          if (node.style.backgroundColor && node.style.backgroundColor.includes("oklch")) {
            node.style.backgroundColor = convertUnsupportedColors(node.style.backgroundColor);
          }
          if (node.style.borderColor && node.style.borderColor.includes("oklch")) {
            node.style.borderColor = convertUnsupportedColors(node.style.borderColor);
          }
        });

        // Explicitly preserve title, line, checkmark and accent colors for html2canvas
        const colorElements = clonedEl.querySelectorAll<HTMLElement>("h1, h2, [class*='BA2343'], .doc-title, .doc-accent, [class*='rose']");
        colorElements.forEach((el) => {
          if (el.className?.includes("BA2343") || el.className?.includes("doc-title") || el.tagName === "H2") {
            el.style.color = "#BA2343";
            el.style.borderBottomColor = "#fecdd3";
          }
          if (el.className?.includes("text-rose-500") || el.className?.includes("doc-accent")) {
            el.style.color = "#f43f5e";
          }
          if (el.className?.includes("text-rose-700") || el.tagName === "H1") {
            el.style.color = "#be123c";
          }
          if (el.className?.includes("border-rose-200") || el.className?.includes("border-rose-300")) {
            el.style.borderColor = "#fecdd3";
            el.style.borderBottomColor = "#fecdd3";
          }
          if (el.className?.includes("border-rose-500")) {
            el.style.borderColor = "#f43f5e";
            el.style.color = "#f43f5e";
          }
        });
      },
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.98);

    const pdf = new jsPDF({
      orientation,
      unit: "mm",
      format,
      compress: true,
    });

    // Fill the exact full A5 page (148mm x 210mm) with zero borders or truncation
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight, undefined, "FAST");

    const blob = pdf.output("blob");
    const url = URL.createObjectURL(blob);
    const dataUri = pdf.output("datauristring");
    const base64 = dataUri.includes(",") ? dataUri.split(",")[1] : "";

    return { blob, url, filename, previewImageUrl: imgData, base64 };
  } catch (error) {
    console.error("[pdfUtils] Error generating PDF:", error);
    return null;
  } finally {
    window.getComputedStyle = originalGetComputedStyle;
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
};
