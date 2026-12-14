// Merchant pitch art. All paths are in native canvas coordinates.
const orange = "#ff6600",
  gold = "#ffd329",
  white = "#fffaf2";
function ramp(c, x, y, a, b, ...stops) {
  const g = c.createLinearGradient(x, y, a, b);
  stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
  return g;
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function lettering(
  c,
  str,
  x,
  y,
  px,
  width,
  color,
  spacing = -0.045,
  weight = 900,
) {
  c.save();
  c.font = weight + " " + px + "px Arial, sans-serif";
  c.letterSpacing = px * spacing + "px";
  c.translate(x, y);
  c.scale(Math.min(1, width / Math.max(1, c.measureText(str).width)), 1);
  c.fillStyle = color;
  c.fillText(str, 0, 0);
  c.restore();
}
function box(c, x, y, w, h, r, col) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = col;
  c.fill();
}
function drawBrand(
  c,
  shop,
  perk,
  rule,
  foil,
  label = "SAMPLE ONLY",
  caption = "MERCHANT PREVIEW",
) {
  c.save();
  box(
    c,
    3,
    3,
    1614,
    1014,
    88,
    ramp(
      c,
      0,
      0,
      1620,
      970,
      orange,
      "#fff5b5",
      "#d98a00",
      "#542000",
      gold,
      "#fff6ae",
      orange,
    ),
  );
  box(c, 12, 12, 1596, 996, 80, "#080808");
  c.clip();
  glow(c, 1240, 290, 680, "#ff550079");
  glow(c, 30, 1010, 790, "#ff590043");
  for (let i = 0; i < 77; i++) {
    c.beginPath();
    c.ellipse(
      1490,
      431,
      300 + i * 5,
      390 + i * 7,
      0.32 + i * 0.006,
      0,
      2 * Math.PI,
    );
    c.strokeStyle =
      "rgba(255,145,0," +
      (0.06 + 0.37 * Math.pow(Math.cos(i * 0.081), 4)) +
      ")";
    c.lineWidth = 2;
    c.stroke();
  }
  c.shadowColor = "#000c";
  c.shadowBlur = 39;
  c.shadowOffsetY = 30;
  if (foil.naturalWidth) {
    c.filter = "saturate(1.65) contrast(1.08)";
    c.drawImage(foil, 882, 30, 828, 828);
    c.filter = "none";
  }
  c.shadowColor = "transparent";
  lettering(c, "Promo", 86, 160, 94, 290, white);
  c.font = "900 94px Arial, sans-serif";
  c.letterSpacing = "-4.23px";
  lettering(
    c,
    "Card",
    86 + Math.min(290, c.measureText("Promo").width),
    160,
    94,
    253,
    orange,
  );
  lettering(c, "BY PROMORANG", 94, 222, 31, 550, gold, 0.155);
  lettering(c, shop, 92, 371, 61, 907, gold, -0.02);
  const words = perk.split(/\s+/);
  let lines = [perk],
    best = Infinity;
  c.font = "900 120px Arial, sans-serif";
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const score = Math.max(...pair.map((s) => c.measureText(s).width));
    if (score < best) {
      best = score;
      lines = pair;
    }
  }
  lines.forEach((l, i) =>
    lettering(
      c,
      l,
      85,
      lines.length === 1 ? 602 : 531 + i * 132,
      141,
      887,
      white,
    ),
  );
  lettering(c, rule, 94, 795, 46, 1420, white, -0.012, 500);
  c.fillStyle = "#ffffff45";
  c.fillRect(96, 855, 1428, 2);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < 3 ? orange : gold;
    c.beginPath();
    c.moveTo(96 + i * 29, 949);
    c.lineTo(115 + i * 29, 905);
    c.lineTo(133 + i * 29, 905);
    c.lineTo(114 + i * 29, 949);
    c.fill();
  }
  lettering(c, caption, 285, 943, 39, 700, white, 0.085);
  c.textAlign = "right";
  lettering(c, label, 1522, 943, 39, 490, gold, 0.085);
  c.restore();
}

export { drawBrand, lettering, box, glow, ramp, orange, gold, white };
