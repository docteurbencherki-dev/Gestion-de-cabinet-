/**
 * Print utility for Saned Clinic
 * Handles standalone document generation, Electron native print dialog integration ("Options d'impression"),
 * and seamless fallback to web browser printing.
 */

export interface PrintOptions {
  title?: string;
  format?: "A4" | "A5" | "auto";
  orientation?: "portrait" | "landscape";
  silent?: boolean;
}

export const generatePrintableHtml = (
  elementId: string,
  options?: PrintOptions | string
): string | null => {
  const opts: PrintOptions = typeof options === "string" ? { title: options } : options || {};
  const title = opts.title || "Impression";
  const reqFormat = opts.format && opts.format !== "auto" ? opts.format : "A5";
  const reqOrientation = opts.orientation || "portrait";
  const pageSize = `${reqFormat} ${reqOrientation}`;

  const isA5 = reqFormat === "A5";
  const isLandscape = reqOrientation === "landscape";
  const sheetWidth = isA5 ? (isLandscape ? "210mm" : "148mm") : (isLandscape ? "297mm" : "210mm");
  const sheetHeight = isA5 ? (isLandscape ? "148mm" : "210mm") : (isLandscape ? "210mm" : "297mm");

  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id ${elementId} not found`);
    return null;
  }

  // Copy all style/link elements from current page + extract active stylesheet rules
  const headElements = document.head.querySelectorAll('link[rel="stylesheet"], style');
  let clonedHeadHtml = "";
  headElements.forEach((el) => {
    clonedHeadHtml += el.outerHTML;
  });

  // Extract compiled CSS rules (Tailwind v4 inlined styles)
  let inlinedStyles = "";
  try {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        if (sheet.cssRules) {
          for (let j = 0; j < sheet.cssRules.length; j++) {
            inlinedStyles += sheet.cssRules[j].cssText + "\n";
          }
        }
      } catch (e) {
        // Ignore cross-origin stylesheets
      }
    }
  } catch (e) {}

  // Clone element and clean preview inline transforms
  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.opacity = "1";
  clone.style.visibility = "visible";
  clone.style.transform = "none";
  clone.style.display = "flex";
  clone.style.flexDirection = "column";
  clone.style.justifyContent = "space-between";
  clone.style.width = sheetWidth;
  clone.style.minWidth = sheetWidth;
  clone.style.maxWidth = sheetWidth;
  clone.style.height = sheetHeight;
  clone.style.maxHeight = sheetHeight;
  clone.style.boxSizing = "border-box";
  clone.style.marginLeft = "0";
  clone.style.marginRight = "0";
  clone.style.marginTop = "0";
  clone.style.marginBottom = "0";
  clone.style.boxShadow = "none";
  clone.style.border = "none";
  clone.style.overflow = "hidden";

  // Remove any artificial fixed cm min-heights from preview that cause page overflow in A5
  clone.querySelectorAll('[style*="minHeight"], [style*="min-height"]').forEach((el) => {
    (el as HTMLElement).style.minHeight = "0";
  });
  clone.querySelectorAll('[class*="min-h-"]').forEach((el) => {
    (el as HTMLElement).style.minHeight = "0";
  });

  // Replace inputs and textareas in the clone with clean text elements containing their live values
  const origInputs = element.querySelectorAll("input, textarea");
  const cloneInputs = clone.querySelectorAll("input, textarea");
  origInputs.forEach((orig, idx) => {
    const cl = cloneInputs[idx];
    if (!cl) return;
    if (orig instanceof HTMLInputElement) {
      const val = orig.value || "";
      const span = document.createElement("span");
      span.textContent = val;
      span.className = ((cl.className || "")
        .replace(/\btruncate\b/g, "")
        .replace(/\boverflow-hidden\b/g, "")
        .replace(/\bmin-w-0\b/g, "")) + " print-converted-input";
      span.style.display = "inline-block";
      span.style.opacity = "1";
      span.style.visibility = "visible";
      span.style.overflow = "visible";
      span.style.lineHeight = "1.5";
      span.style.paddingTop = "1px";
      span.style.paddingBottom = "2px";
      span.style.wordBreak = "break-word";
      span.style.overflowWrap = "break-word";
      span.style.whiteSpace = "normal";
      span.style.unicodeBidi = "plaintext";
      span.style.fontSize = "13px";
      span.style.flex = "1 1 auto";
      span.style.minWidth = val.length > 0 ? "20px" : "0px";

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

      if (isTitle) {
        span.style.fontSize = "14px";
        span.style.fontWeight = "900";
        span.style.letterSpacing = "0.08em";
        span.style.textTransform = "uppercase";
        span.style.width = "100%";
        span.style.textAlign = "center";
        span.style.display = "block";
        span.style.borderBottom = "1px solid #fecdd3";
        span.style.paddingBottom = "6px";
        span.style.marginBottom = "8px";
      }
      cl.parentNode?.replaceChild(span, cl);
    } else if (orig instanceof HTMLTextAreaElement) {
      const val = orig.value || "";
      const div = document.createElement("div");
      div.textContent = val;
      div.className = (cl.className || "") + " print-converted-textarea";
      div.style.display = "block";
      div.style.width = "100%";
      div.style.color = "#0f172a";
      div.style.opacity = "1";
      div.style.visibility = "visible";
      div.style.whiteSpace = "pre-wrap";
      div.style.wordBreak = "break-word";
      div.style.overflowWrap = "break-word";
      div.style.unicodeBidi = "plaintext";
      div.style.minHeight = "0";
      div.style.height = "auto";
      div.style.fontSize = "13px";
      div.style.lineHeight = "1.5";
      div.style.marginTop = "6px";
      div.style.marginBottom = "6px";

      if (cl.className?.includes("radio-item-textarea")) {
        div.style.marginTop = "0px";
        div.style.marginBottom = "0px";
        div.style.lineHeight = "1.35";
        div.style.fontWeight = "600";
        div.style.flex = "1 1 auto";
      }

      cl.parentNode?.replaceChild(div, cl);
    }
  });

  // Lock footer to bottom of page (lifted 10px so phone numbers are completely visible)
  const footerEl = clone.querySelector<HTMLElement>('.doc-footer-container, [data-doc-footer="true"], .doc-footer-wrapper');
  if (footerEl) {
    footerEl.style.position = "absolute";
    footerEl.style.bottom = "10px";
    footerEl.style.left = "0";
    footerEl.style.right = "0";
    footerEl.style.width = "100%";
    footerEl.style.margin = "0";
    footerEl.style.color = "#000000";
    footerEl.querySelectorAll<HTMLElement>("p, span, div").forEach((t) => {
      t.style.color = "#000000";
    });
  }

  // Preserve title, line, checkmark and accent colors
  const colorElements = clone.querySelectorAll<HTMLElement>("h1, h2, [class*='BA2343'], .doc-title, .doc-accent, [class*='rose']");
  colorElements.forEach((el) => {
    if (el.className?.includes("BA2343") || el.className?.includes("doc-title") || el.tagName === "H2") {
      el.style.setProperty("color", "#BA2343", "important");
      el.style.setProperty("border-bottom-color", "#fecdd3", "important");
    }
    if (el.className?.includes("text-rose-500") || el.className?.includes("doc-accent")) {
      el.style.setProperty("color", "#f43f5e", "important");
    }
    if (el.className?.includes("text-rose-700") || el.tagName === "H1") {
      el.style.setProperty("color", "#be123c", "important");
    }
    if (el.className?.includes("border-rose-200") || el.className?.includes("border-rose-300")) {
      el.style.setProperty("border-color", "#fecdd3", "important");
      el.style.setProperty("border-bottom-color", "#fecdd3", "important");
    }
    if (el.className?.includes("border-rose-500")) {
      el.style.setProperty("border-color", "#f43f5e", "important");
      el.style.setProperty("color", "#f43f5e", "important");
    }
  });

  return `
    <!DOCTYPE html>
    <html dir="${document.documentElement.dir || "ltr"}">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@100;200;300;400;500;600;700;800;900&display=swap">
        ${clonedHeadHtml}
        ${inlinedStyles ? `<style id="inlined-app-styles">${inlinedStyles}</style>` : ""}
        <style>
          @page {
            size: ${pageSize};
            size: ${isA5 ? (isLandscape ? "210mm 148mm" : "148mm 210mm") : (isLandscape ? "297mm 210mm" : "210mm 297mm")};
            margin: 0mm;
          }
          * {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            font-family: "Outfit", "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif !important;
            direction: ltr;
            width: ${sheetWidth} !important;
            height: ${sheetHeight} !important;
            max-width: ${sheetWidth} !important;
            max-height: ${sheetHeight} !important;
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
            overflow: hidden !important;
          }
          .print-wrapper {
            width: ${sheetWidth} !important;
            height: ${sheetHeight} !important;
            min-height: ${sheetHeight} !important;
            max-height: ${sheetHeight} !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            box-sizing: border-box !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            overflow: hidden !important;
          }
          body > *,
          body > *:not(#root) {
            display: flex !important;
            flex-direction: column !important;
            visibility: visible !important;
            opacity: 1 !important;
            width: 100% !important;
          }
          #${elementId} {
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            visibility: visible !important;
            opacity: 1 !important;
            transform: none !important;
            position: static !important;
            width: ${sheetWidth} !important;
            min-width: ${sheetWidth} !important;
            max-width: ${sheetWidth} !important;
            height: ${sheetHeight} !important;
            min-height: ${sheetHeight} !important;
            max-height: ${sheetHeight} !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            overflow: hidden !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
            box-sizing: border-box !important;
            padding: 0 !important;
          }

          /* Exact preservation of title, line, checkmark and accent colors in print */
          h1, .text-rose-700 {
            color: #be123c !important;
          }
          h2, .doc-title, [class*="BA2343"] {
            color: #BA2343 !important;
          }
          .border-rose-200, [class*="rose-200"] {
            border-color: #fecdd3 !important;
            border-bottom-color: #fecdd3 !important;
          }
          .text-rose-500, .doc-accent, [class*="rose-500"] {
            color: #f43f5e !important;
          }
          .border-rose-500, [class*="border-rose-500"] {
            border-color: #f43f5e !important;
          }

          /* Exact Flexbox Direction & Layout Rules */
          #${elementId} .flex,
          #${elementId} [class~="flex"] {
            display: flex !important;
          }
          #${elementId} .inline-flex,
          #${elementId} [class~="inline-flex"] {
            display: inline-flex !important;
          }
          #${elementId} .flex-col,
          #${elementId} [class~="flex-col"],
          #${elementId} [class*="flex-col"] {
            display: flex !important;
            flex-direction: column !important;
          }
          #${elementId} .flex-row,
          #${elementId} [class~="flex-row"] {
            display: flex !important;
            flex-direction: row !important;
          }
          #${elementId} .flex-1,
          #${elementId} [class~="flex-1"] {
            flex: 1 1 0% !important;
          }
          #${elementId} .shrink-0,
          #${elementId} [class~="shrink-0"] {
            flex-shrink: 0 !important;
          }
          #${elementId} .grow,
          #${elementId} [class~="grow"] {
            flex-grow: 1 !important;
          }
          #${elementId} .flex-wrap,
          #${elementId} [class~="flex-wrap"] {
            flex-wrap: wrap !important;
          }

          /* Alignment & Justification */
          #${elementId} .items-center,
          #${elementId} [class~="items-center"] {
            align-items: center !important;
          }
          #${elementId} .items-start,
          #${elementId} [class~="items-start"] {
            align-items: flex-start !important;
          }
          #${elementId} .items-end,
          #${elementId} [class~="items-end"] {
            align-items: flex-end !important;
          }
          #${elementId} .justify-between,
          #${elementId} [class~="justify-between"] {
            justify-content: space-between !important;
          }
          #${elementId} .justify-end,
          #${elementId} [class~="justify-end"] {
            justify-content: flex-end !important;
          }
          #${elementId} .justify-center,
          #${elementId} [class~="justify-center"] {
            justify-content: center !important;
          }
          #${elementId} .justify-start,
          #${elementId} [class~="justify-start"] {
            justify-content: flex-start !important;
          }

          /* Widths */
          #${elementId} .w-full,
          #${elementId} [class~="w-full"] {
            width: 100% !important;
          }

          /* Header & Footer images */
          #${elementId} .doc-header-container,
          #${elementId} .doc-footer-container {
            width: 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            line-height: 0 !important;
            display: block !important;
          }
          #${elementId} .doc-header-img,
          #${elementId} .doc-header-container img {
            width: 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            max-height: 3.2cm !important;
            object-fit: contain !important;
            display: block !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #${elementId} .doc-footer-img,
          #${elementId} .doc-footer-container img {
            width: 100% !important;
            min-width: 100% !important;
            max-width: 100% !important;
            max-height: 2.2cm !important;
            object-fit: contain !important;
            display: block !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #${elementId} .doc-footer-container {
            margin-top: auto !important;
            padding-bottom: 6px !important;
            color: #000000 !important;
          }
          #${elementId} .doc-footer-container p,
          #${elementId} .doc-footer-container span {
            color: #000000 !important;
          }

          /* Typography Protection */
          #${elementId} span,
          #${elementId} p,
          #${elementId} div,
          #${elementId} h1,
          #${elementId} h2,
          #${elementId} h3,
          #${elementId} h4,
          #${elementId} strong {
            overflow: visible !important;
            text-overflow: clip !important;
            word-break: normal !important;
            overflow-wrap: break-word !important;
            unicode-bidi: plaintext !important;
          }

          #${elementId} .print-converted-input {
            display: inline-block !important;
            color: #0f172a !important;
          }

          #${elementId} .print-converted-textarea {
            display: block !important;
            width: 100% !important;
            white-space: pre-wrap !important;
            font-size: 14px !important;
            line-height: 1.65 !important;
            color: #0f172a !important;
          }

          .no-print,
          #${elementId} .no-print,
          .hidden {
            display: none !important;
          }
        </style>
      </head>
      <body class="bg-white">
        <div class="print-wrapper">
          ${clone.outerHTML}
        </div>
      </body>
    </html>
  `;
};

export const printElement = async (
  elementId: string,
  options?: PrintOptions | string
) => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id ${elementId} not found`);
    window.print();
    return;
  }

  const html = generatePrintableHtml(elementId, options || "Impression");
  if (!html) {
    window.print();
    return;
  }

  // 1. Electron environment check:
  // If running inside the Electron desktop app, invoke the native IPC handler.
  // Supports direct silent printing (silent: true) without opening printer dialog.
  if (window.electronAPI?.printDocument) {
    try {
      const isSilent = typeof options === "object" ? Boolean(options.silent) : false;
      const reqFormat = typeof options === "object" && options.format && options.format !== "auto" ? options.format : "A5";
      const reqOrientation = typeof options === "object" && options.orientation ? options.orientation : "portrait";
      const isLandscape = reqOrientation === "landscape";

      console.log(`[Print] Invoking Electron native print (silent=${isSilent}, format=${reqFormat}, orientation=${reqOrientation})...`);
      await window.electronAPI.printDocument({
        html,
        title: typeof options === "string" ? options : options?.title || "Impression",
        silent: isSilent,
        format: reqFormat,
        orientation: reqOrientation,
        pageSize: reqFormat === "A4" ? "A4" : "A5",
        landscape: isLandscape,
      });
      return;
    } catch (err) {
      console.error("[Print] Electron native print error, falling back to iframe:", err);
    }
  }

  // 2. Web browser fallback:
  // Clean up any old print iframes
  document.querySelectorAll('iframe[id^="print-iframe-"]').forEach((el) => {
    try {
      el.remove();
    } catch (e) {}
  });

  const opts: PrintOptions = typeof options === "string" ? { title: options } : options || {};
  const isA4 = opts.format === "A4";

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.bottom = "0";
  iframe.style.right = "0";
  iframe.style.width = isA4 ? "210mm" : "148mm";
  iframe.style.height = isA4 ? "297mm" : "210mm";
  iframe.style.border = "none";
  iframe.style.visibility = "visible";
  iframe.style.opacity = "0.01";
  iframe.style.zIndex = "-99999";
  iframe.style.pointerEvents = "none";
  iframe.style.backgroundColor = "#ffffff";
  iframe.id = "print-iframe-" + Date.now();
  document.body.appendChild(iframe);

  const pri = iframe.contentWindow;
  if (!pri) {
    console.error("Could not access iframe window");
    window.print();
    return;
  }

  pri.document.open();
  pri.document.write(html);
  pri.document.close();

  let attempts = 0;
  const maxAttempts = 20;

  const checkReadyAndPrint = () => {
    const images = Array.from(pri.document.getElementsByTagName("img"));
    const allImagesLoaded = images.every((img) => img.complete);

    if (allImagesLoaded || attempts >= maxAttempts) {
      setTimeout(() => {
        try {
          pri.focus();
          pri.print();
        } catch (e) {
          console.error("Iframe print error:", e);
          window.print();
        }
        setTimeout(() => {
          try {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          } catch (e) {}
        }, 15000);
      }, 250);
    } else {
      attempts++;
      setTimeout(checkReadyAndPrint, 100);
    }
  };

  if (pri.document.readyState === "complete") {
    checkReadyAndPrint();
  } else {
    pri.onload = () => checkReadyAndPrint();
    setTimeout(checkReadyAndPrint, 300);
  }
};

export const previewPrintElement = (elementId: string) => {
  // Directly trigger print options for the given element so the print dialog / options appears without blocked popups
  printElement(elementId);
};

export const printIframeHack = () => {
  try {
    window.focus();
    window.print();
  } catch (e) {
    console.error("Print failed", e);
  }
};
