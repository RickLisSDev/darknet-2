import { art } from "./art";
export const wallpapers = [
  "Закат над портом",
  "Бирюзовый прилив",
  "Полярная ночь",
  "Лунная трасса",
  "Медные дюны",
  "Малахит",
  "Ледяное озеро",
  "Розовая орбита",
  "Долина огней",
  "Затмение",
];
const palettes = [
  ["#030821", "#3640ac", "#ed70ef"],
  ["#251229", "#cd5344", "#ffd077"],
  ["#021922", "#116966", "#85ffcb"],
  ["#101437", "#445987", "#abebff"],
  ["#180f2d", "#8c3d8e", "#ffc8f4"],
  ["#171421", "#372658", "#ff8156"],
  ["#090617", "#330c28", "#ff4261"],
];
function landscape(seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 450;
  const ctx = canvas.getContext("2d")!,
    [night, haze, light] = palettes[seed];
  let state = seed + 47;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sky = ctx.createLinearGradient(0, 0, 0, 295);
  sky.addColorStop(0, night);
  sky.addColorStop(0.82, haze);
  sky.addColorStop(1, light);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 800, 450);
  ctx.fillStyle = "#ffffff99";
  for (let i = 0; i < 620; i++)
    ctx.fillRect(random() * 800, random() * 200, 1 + random(), 1);
  const x = seed % 2 ? 325 : 475,
    y = seed === 6 ? 155 : 178,
    r = seed === 6 ? 96 : 50 + seed * 6;
  ctx.shadowColor = light;
  ctx.shadowBlur = 36;
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (seed === 6) {
    ctx.fillStyle = night;
    ctx.beginPath();
    ctx.arc(x + 2, y - 2, r - 4, 0, 7);
    ctx.fill();
  }
  if (seed === 4) {
    ctx.strokeStyle = light;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, 165, 18, -0.34, 0, 7);
    ctx.stroke();
  }
  for (let layer = 0; layer < 4; layer++) {
    ctx.fillStyle = night;
    ctx.globalAlpha = 0.35 + layer * 0.21;
    const shift = random() * 12;
    for (let i = 0; i < 800; i++) {
      let height =
        208 +
        layer * 25 +
        Math.sin(shift + i / 76) * 25 +
        Math.sin(i / 23 + shift) * 12;
      if (seed !== 1) height += random() * 5 + Math.sin(i / 7) * 4;
      ctx.fillRect(i, height, 1, 450 - height);
    }
  }
  ctx.globalAlpha = 1;
  if (seed === 0 || seed === 6) {
    ctx.strokeStyle = light;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    for (let i = -16; i <= 16; i++) {
      ctx.moveTo(400 + i * 6, 304);
      ctx.lineTo(400 + i * 90, 450);
    }
    for (let j = 0; j < 13; j++) {
      ctx.moveTo(0, 304 + j * j);
      ctx.lineTo(800, 304 + j * j);
    }
    ctx.stroke();
  } else if (seed === 2 || seed === 3) {
    ctx.fillStyle = night;
    ctx.fillRect(0, 302, 800, 150);
    ctx.fillStyle = light;
    for (let j = 0; j < 1200; j++) {
      ctx.globalAlpha = random() * 0.48;
      ctx.fillRect(
        x + (random() - 0.5) * (j % 2 ? 180 : 1040),
        302 + random() * 150,
        random() * 21,
        1,
      );
    }
  } else if (seed === 5) {
    ctx.fillStyle = light;
    for (let i = 0; i < 700; i++) {
      ctx.globalAlpha = random();
      ctx.fillRect(random() * 800, 310 + random() * 140, random() * 3, 2);
    }
  }
  return canvas.toDataURL();
}
export const backgrounds = [...art, ...palettes.map((_, i) => landscape(i))];
