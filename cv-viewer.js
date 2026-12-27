const viewer = document.querySelector(".cv-viewer");
const pdfLink = viewer.querySelector("a");
const zoomControls = document.querySelector(".cv-zoom");
const zoomOut = zoomControls.querySelector("[data-zoom-out]");
const zoomIn = zoomControls.querySelector("[data-zoom-in]");
const reset = zoomControls.querySelector("[data-zoom-reset]");

let zoom = 100;

function setZoom(percent) {
  const middle = (viewer.scrollLeft + viewer.clientWidth / 2) / viewer.scrollWidth;
  const position = viewer.scrollTop / (viewer.scrollHeight - viewer.clientHeight || 1);
  zoom = percent;
  viewer.style.setProperty("--page-width", `${percent}%`);
  viewer.scrollLeft = middle * viewer.scrollWidth - viewer.clientWidth / 2;
  viewer.scrollTop = position * (viewer.scrollHeight - viewer.clientHeight);
  reset.textContent = `${percent}%`;
  zoomOut.disabled = percent <= 75;
  zoomIn.disabled = percent >= 250;
}

zoomOut.addEventListener("click", () => setZoom(zoom - 25));
zoomIn.addEventListener("click", () => setZoom(zoom + 25));
reset.addEventListener("click", () => setZoom(100));

async function displayCV() {
  const { getDocument, GlobalWorkerOptions, TextLayer } = await import("./assets/pdfjs/pdf.min.mjs");
  GlobalWorkerOptions.workerSrc = new URL("./assets/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const pdf = await getDocument(pdfLink.href).promise;
  const pages = document.createDocumentFragment();

  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1 });
    const sheet = document.createElement("div");
    sheet.className = "cv-page-sheet";
    sheet.setAttribute("role", "group");
    sheet.setAttribute("aria-label", `Page ${number} of ${pdf.numPages}`);

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const image = page.getViewport({ scale: 3 });
    canvas.width = image.width;
    canvas.height = image.height;
    await page.render({ canvas, viewport: image }).promise;

    const text = document.createElement("div");
    text.className = "textLayer";
    sheet.append(canvas, text);
    pages.append(sheet);
    await new TextLayer({ container: text, viewport, textContentSource: page.streamTextContent() }).render();
    new ResizeObserver(([entry]) => {
      text.style.setProperty("--total-scale-factor", entry.contentRect.width / viewport.width);
    }).observe(sheet);
  }

  viewer.replaceChildren(pages);
  zoomControls.hidden = false;
  setZoom(100);
}

displayCV().catch(() => {
  const pdf = document.createElement("object");
  pdf.data = pdfLink.href;
  pdf.type = "application/pdf";
  pdf.setAttribute("aria-label", viewer.getAttribute("aria-label"));
  pdf.append(pdfLink);
  viewer.replaceChildren(pdf);
});
