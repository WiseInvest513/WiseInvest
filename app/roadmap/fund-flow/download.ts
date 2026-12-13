async function embedImage(path: string) {
  if (!path.startsWith("/images/")) throw new Error("Unexpected chart asset");
  const response = await fetch(path);
  if (!response.ok) throw new Error("Chart image unavailable");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function downloadPoster(svg: SVGSVGElement, name = "跨境资金出入地图") {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const assets = new Map<string, Promise<string>>();
  await Promise.all(Array.from(copy.querySelectorAll("image"), async image => {
    const path = image.getAttribute("href") ?? "";
    if (!assets.has(path)) assets.set(path, embedImage(path));
    image.setAttribute("href", await assets.get(path)!);
  }));

  const xml = new XMLSerializer().serializeToString(copy);
  const svgUrl = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    image.src = svgUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = svg.viewBox.baseVal.width * 2;
    canvas.height = svg.viewBox.baseVal.height * 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
    if (!png) throw new Error("PNG export failed");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(png);
    link.download = `WiseInvest-${name}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
