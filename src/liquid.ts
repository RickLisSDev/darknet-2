// Project gravity onto a tilted vessel. Each layer occupies a constant
// fraction of the cross-section, except for the volume in transit.
export function liquid(
  node: HTMLElement,
  layers: string[],
  amount: number,
  source: boolean,
) {
  if (node.closest(".still")) return;
  let canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d")!;
  let w = (canvas.width = node.clientWidth),
    h = (canvas.height = node.clientHeight);
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none";
  node.append(canvas);
  node.classList.add("flowing");
  let start = performance.now();
  function frame(now: number) {
    let t = (now - start) / 650;
    if (t >= 1 || !node.isConnected) {
      canvas.remove();
      node.classList.remove("flowing");
      return;
    }
    let m = new DOMMatrix(
      getComputedStyle(node).transform === "none"
        ? undefined
        : getComputedStyle(node).transform,
    );
    let flow = Math.max(0, Math.min(1, (t - 0.3) / 0.4)),
      volume = layers.length - amount * (source ? flow : 1 - flow);
    let slope = m.b + Math.sin(t * 23) * 0.08 * (1 - t),
      vertical = m.d;
    let heights: number[] = [];
    for (let x = 0; x < w; x += 2)
      for (let y = 0; y < h; y += 2) heights.push(x * slope + y * vertical);
    heights.sort((a, b) => b - a);
    ctx.clearRect(0, 0, w, h);
    for (let j = Math.ceil(volume) - 1; j >= 0; j--) {
      let boundary =
        heights[
          Math.min(
            heights.length - 1,
            Math.floor((heights.length * Math.min(j + 1, volume)) / 4),
          )
        ];
      ctx.fillStyle = layers[j];
      for (let x = 0; x < w; x++) {
        let cut = (boundary - x * slope) / vertical;
        if (vertical > 0) ctx.fillRect(x, cut, 1, Math.max(0, h - cut));
        else ctx.fillRect(x, 0, 1, Math.max(0, cut));
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
