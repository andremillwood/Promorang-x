import { useEffect, useRef } from "react";
export function ReturnCard({
  merchant,
  title,
  terms,
  finish,
  label,
}: {
  merchant: string;
  title: string;
  terms: string;
  finish: string;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const img = new Image();
    let active = true;
    let brand: ((...args: any[]) => void) | undefined;
    const render = () => {
      if (!active) return;
      if (brand && ref.current) {
        const canvas = ref.current;
        canvas.setAttribute(
          "aria-label",
          [merchant, title, terms, label].join(". "),
        );
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        brand(
          ctx,
          merchant,
          title,
          terms,
          img,
          label,
          label === "PROPOSAL ONLY" ? "MERCHANT PREVIEW" : "PROMOCARD",
        );
        return;
      }
      if (ref.current)
        paint(ref.current, img, merchant, title, terms, finish, label);
    };
    if (finish === "Promorang") {
      const url = "/promocard-brand-v1.js";
      import(/* @vite-ignore */ url).then(
        (module) => {
          brand = module.drawBrand;
          render();
        },
        () => render(),
      );
    }
    img.onload = render;
    img.src = "/promocard-foil.webp";
    render();
    return () => {
      active = false;
      img.onload = null;
    };
  }, [merchant, title, terms, finish, label]);
  return (
    <canvas
      role="img"
      ref={ref}
      width={1620}
      height={1020}
      className="w-full h-auto"
    />
  );
}
function type(
  c: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  max: number,
  color = "#fff5da",
  font = "bold @px Arial",
) {
  do {
    c.font = font.replace("@", size--);
  } while (c.measureText(str).width > max && size > 14);
  c.fillStyle = color;
  c.fillText(str, x, y, max);
}
function paint(
  card: HTMLCanvasElement,
  foil: HTMLImageElement,
  shop: string,
  perk: string,
  rule: string,
  finish: string,
  label: string,
) {
  const ctx = card.getContext("2d")!;
  card.setAttribute("aria-label", [shop, perk, rule, label].join(". "));
  const c = ctx;
  c.clearRect(0, 0, 1620, 1020);
  c.save();
  c.beginPath();
  c.roundRect(4, 4, 1612, 1012, 85);
  c.clip();
  const grad = c.createLinearGradient(0, 0, 1540, 1040);
  const palette = [
    ["#326454", "#081a18", "#184036"],
    ["#4f4c48", "#111112", "#302c28"],
    ["#474785", "#11102c", "#27245b"],
  ][
    Math.max(
      0,
      ["Forest", "Obsidian", "Indigo"].indexOf(
        finish === "Promorang" ? "Obsidian" : finish,
      ),
    )
  ];
  palette.forEach((v, i) => grad.addColorStop(i * 0.5, v));
  c.fillStyle = grad;
  c.fillRect(0, 0, 1620, 1020);
  for (let i = 0; i < 104; i++) {
    c.beginPath();
    c.ellipse(
      1490,
      480,
      318 + i * 5,
      370 + i * 7,
      0.15 + i * 0.008,
      0,
      Math.PI * 2,
    );
    c.strokeStyle =
      "rgba(255,209,139," +
      (0.08 + 0.17 * Math.pow(Math.cos(i * 0.08), 2)) +
      ")";
    c.lineWidth = 2;
    c.stroke();
  }
  const shine = c.createLinearGradient(0, 0, 1620, 0);
  ["#ffdeab", "#ffffff38", "#ffdeab", "#ffffff66"].forEach((v, i) =>
    shine.addColorStop(i / 3, v),
  );
  c.beginPath();
  c.roundRect(7, 7, 1606, 1006, 83);
  c.strokeStyle = shine;
  c.lineWidth = 10;
  c.stroke();
  c.shadowColor = "#0008";
  c.shadowBlur = 48;
  c.shadowOffsetY = 32;
  if (foil.naturalWidth) c.drawImage(foil, 886, 60, 830, 830);
  c.shadowColor = "transparent";
  type(c, "PromoCard", 94, 153, 86, 620);
  type(c, "BY PROMORANG", 100, 211, 32, 570, "#ffc58d", "bold @px monospace");
  type(c, shop, 96, 376, 55, 860, "#ffbd82");
  let words = perk.split(/\s+/),
    lines = [perk];
  if (words.length > 1) {
    let mid = 1;
    for (let i = 2; i < words.length; i++)
      if (
        Math.abs(words.slice(0, i).join(" ").length - perk.length / 2) <
        Math.abs(words.slice(0, mid).join(" ").length - perk.length / 2)
      )
        mid = i;
    lines = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
  }
  c.font = "bold 136px Georgia";
  const size = Math.min(
    136,
    (136 * 880) / Math.max(...lines.map((l) => c.measureText(l).width)),
  );
  lines.forEach((l, i) =>
    type(
      c,
      l,
      90,
      598 + (i - (lines.length - 1) / 2) * size * 1.04,
      size,
      880,
      "#fff7e6",
      "bold @px Georgia",
    ),
  );
  type(c, rule, 98, 802, 46, 1330);
  c.fillStyle = "#ffffff40";
  c.fillRect(98, 864, 1424, 2);
  type(c, "RETURN PERK", 98, 949, 34, 650, "#ffca97", "bold @px monospace");
  c.textAlign = "right";
  type(c, label, 1522, 949, 34, 650, "#fff5da", "bold @px monospace");
  c.restore();
}
