export function setupRoom() {
  const product = document.querySelector<HTMLButtonElement>(".r-product");
  const viewer = document.querySelector<HTMLDialogElement>(".r-viewer");
  if (!product || !viewer) return;

  const stocks = document.querySelectorAll<HTMLButtonElement>(".r-selector button");
  const scenes = document.querySelectorAll<HTMLImageElement>(".r-photos img");
  const show = (selector: string, index: number) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((el,i) => el.hidden = i !== index);
  };
  stocks.forEach((button,index) => {
    button.onclick = () => {
      stocks.forEach(el => el.setAttribute("aria-pressed", String(el === button)));
      show(".r-product img",index);
      show(".r-stock p",index);
    };
  });
  document.querySelectorAll<HTMLButtonElement>(".r-scenes button").forEach(button => {
    button.onclick = () => {
      const current = Array.from(scenes).findIndex(el => !el.hidden);
      const next = (current + Number(button.dataset.dir) + scenes.length) % scenes.length;
      show(".r-photos img",next);
      show(".r-scenes p",next);
    };
  });

  const surface = viewer.querySelector<HTMLElement>(".r-turntable")!;
  const box = viewer.querySelector<HTMLElement>(".r-carton")!;
  // Project the six faces of the 2.60 × 1.70 × 1.45 carton separately.
  // This avoids relying on preserve-3d inside a modal on mobile WebKit.
  const sides = [
    [0, 0, 1.45], [0, 180, 1.45],
    [90, 0, 1.70], [-90, 0, 1.70],
    [0, 90, 2.60], [0, -90, 2.60],
  ];
  const faces = Array.from(box.querySelectorAll<HTMLElement>("[data-face]"));
  let yaw = 0, pitch = 0;
  function orient(x: number, y: number) {
    yaw = x;
    pitch = y;
    const rotation = new DOMMatrix().rotate(pitch,0).rotate(0,yaw);
    faces.forEach((face,i) => {
      const [rx,ry,depth] = sides[i];
      const m = rotation.rotate(rx,ry);
      face.hidden = m.m33 < 0.0001;
      if (face.hidden) return;
      const offset = depth / (2 * 2.60);
      face.style.transform = `translate(${m.m31 * offset}em,${m.m32 * offset}em) matrix(${m.a},${m.b},${m.c},${m.d},0,0)`;
      const light = 0.78 + 0.26 * m.m33 - 0.19 * m.m32 - 0.10 * m.m31;
      face.style.filter = `brightness(${light})`;
    });
  }

  product.onclick = () => {
    const active = Array.from(stocks).find(el => el.getAttribute("aria-pressed") === "true")!;
    viewer.querySelector("h2")!.textContent = active.getAttribute("aria-label");
    faces.forEach(face => {
      face.style.backgroundImage = "url(/room36/media/cartons/" + active.dataset.stock + "-" + face.dataset.face + ".webp)";
    });
    orient(-28,-18);
    viewer.showModal();
  };
  let startX = 0, startY = 0;
  surface.onpointerdown = event => {
    if (!event.isPrimary) return;
    surface.setPointerCapture(event.pointerId);
    startX = event.clientX - yaw;
    startY = event.clientY + pitch;
  };
  surface.onpointermove = event => {
    if (surface.hasPointerCapture(event.pointerId)) orient(event.clientX - startX, startY - event.clientY);
  };
  viewer.querySelectorAll<HTMLButtonElement>("[data-turn]").forEach(button => {
    button.onclick = () => orient(yaw + Number(button.dataset.turn),pitch);
  });
  viewer.onkeydown = event => {
    const axes: Record<string, number[]> = { ArrowLeft: [-15,0], ArrowRight: [15,0], ArrowUp: [0,15], ArrowDown: [0,-15] };
    const delta = axes[event.key];
    if (!delta) return;
    event.preventDefault();
    orient(yaw + delta[0],pitch + delta[1]);
  };
  viewer.onclick = event => {
    if (event.target === viewer) viewer.close();
  };
}
