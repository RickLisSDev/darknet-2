export function city(seed: number) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 200;
  const p = c.getContext("2d")!;
  let s = seed + 123,
    rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296,
    r = (n: number) => Math.floor(rand() * n);
  let rect = (x: number, y: number, w: number, h: number, color: any) => {
    p.fillStyle = color;
    p.fillRect(x, y, w, h);
  };
  const [sky, haze, sun, glow, edge] = [
    ["#100f32", "#bc438d", "#ffcb8f", "#ff4677", "#43ffe0"],
    ["#031324", "#119795", "#edffbf", "#42ebde", "#f8c874"],
    ["#160c2a", "#5834b0", "#ffaafa", "#cc67fe", "#6af6ff"],
  ][seed % 3];
  let grad = p.createLinearGradient(0, 0, 0, 170);
  grad.addColorStop(0, sky);
  grad.addColorStop(0.8, haze);
  grad.addColorStop(1, glow);
  rect(0, 0, 640, 200, grad);
  for (let i = 0; i < 220; i++) rect(r(640), r(100), 1, 1, "#ffffff88");
  let x = 455 - seed * 55;
  p.shadowBlur = 42;
  p.shadowColor = glow;
  grad = p.createLinearGradient(0, 28, 0, 134);
  grad.addColorStop(0, sun);
  grad.addColorStop(1, glow);
  p.fillStyle = grad;
  p.beginPath();
  p.arc(x, 81, 53, 0, 7);
  p.fill();
  p.shadowBlur = 0;
  for (let j = 76; j < 137; j += 8)
    rect(x - 54, j, 108, Math.floor((j - 60) / 12), haze);
  for (let j = 0; j < 90; j++) rect(r(640), r(110), r(80), r(3), "#ffb3cb22");
  for (let layer = 0; layer < 4; layer++) {
    let color = ["#472759", "#291c48", "#131632", "#080f20"][layer];
    p.globalAlpha = 0.55 + 0.15 * layer;
    for (let i = -5; i < 640;) {
      let w = 9 + r(12 + layer * 7),
        h =
          40 +
          r(48) +
          Math.floor(Math.min(1, Math.abs(i - x) / 115) * r(90)) -
          layer * 9,
        y = 200 - h;
      if (i > x + 60 && i < x + 105 && layer === 2) y = 29;
      rect(i, y, w, 200 - y, color);
      rect(i + 3, y - 5, w - 7, 6, color);
      if (r(2)) {
        rect(i + 6, y - 23, 1, 22, color);
        rect(i + 6, y - 24, 1, 2, glow);
      }
      rect(i < x ? i + w - 1 : i, y, 1, 45, glow);
      for (let a = i + 3; a < i + w - 3; a += 4)
        for (let b = y + 4; b < 200; b += 5)
          if (r(3) === 0)
            rect(a, b, 2, 2, r(3) ? "#7567bb" : r(2) ? glow : edge);
      if (r(3) === 0) {
        rect(i + 2, y + 5, 5, 26, glow);
        for (let b = 0; b < 6; b++) rect(i + 3, y + 7 + b * 4, 3, 2, sky);
      }
      i += w + r(4);
    }
  }
  p.globalAlpha = 1;
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 640; i++)
      rect(
        i,
        Math.floor(85 + k * 6 + Math.sin(i / 90 + k * 0.1) * 55 + i * 0.08),
        1,
        1,
        "#090d20",
      );
  rect(0, 190, 640, 10, "#070d18");
  return c.toDataURL();
}
export const art = [city(0), city(1), city(2)];
