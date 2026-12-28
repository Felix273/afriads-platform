import type { Art } from "@/components/poster";
import { gotWords, type Street } from "./report";

/** The street of billboards as a picture, for the PDF. The headline is real text, laid over the empty sky. */
export const STREET_SHAPE = { width: 595, height: 400 };
const W = 1785, H = (W * STREET_SHAPE.height) / STREET_SHAPE.width, U = W / 100;
const TONES = [["#19c6b7", "#0e1f35"], ["#d8e0e7", "#0e1f35"], ["#a9b8c7", "#0e1f35"]];

function load(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

function canvas(width: number, height: number) {
  const element = Object.assign(document.createElement("canvas"), { width, height });
  return { element, g: element.getContext("2d")! };
}

const font = (weight: number, size: number) => `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`;

/** Text on one line, cut short with dots when it does not fit. */
function line(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  let kept = text;
  while (kept && g.measureText(kept === text ? text : `${kept}…`).width > width) kept = [...kept].slice(0, -1).join("");
  g.fillText(kept === text ? text : `${kept.trimEnd()}…`, x, y);
}

/** Fills a box with a campaign's picture, or its name on a plain colour, like `Poster` does on the screen. */
async function drawArt(g: CanvasRenderingContext2D, art: Art, x: number, y: number, w: number, h: number, initial = false) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (art.src) {
    const image = await load(art.src);
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const [iw, ih] = [image.naturalWidth * scale, image.naturalHeight * scale];
    g.drawImage(image, x + (w - iw) * (parseFloat(art.at) / 100), y + (h - ih) / 2, iw, ih);
  } else {
    const [paper, ink] = TONES[art.tone];
    const text = initial ? [...art.name][0]?.toUpperCase() ?? "" : art.name;
    g.fillStyle = paper; g.fillRect(x, y, w, h);
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    const size = initial ? h * 0.42 : w * 0.12;
    g.font = font(600, size);
    g.font = font(600, size * Math.min(1, (w * 0.88) / Math.max(1, g.measureText(text).width)));
    g.fillText(text, x + w / 2, y + h / 2);
  }
  g.restore();
}

export async function thumbImage(art: Art): Promise<string> {
  const { element, g } = canvas(160, 160);
  await drawArt(g, art, 0, 0, 160, 160, true);
  return element.toDataURL("image/jpeg", 0.86);
}

export async function streetImage(street: Street | null, artOf: (name: string) => Art): Promise<string> {
  await document.fonts.ready;
  const [far, near] = await Promise.all([load("/photos/nairobi.webp"), load("/photos/nairobi-front.webp")]);
  const { element, g } = canvas(W, H);
  const cityHeight = (W * far.naturalHeight) / far.naturalWidth, cityTop = H - 11 * U + 42.7 * U - cityHeight;
  const fade = (from: number, to: number, stops: [number, string][]) => {
    const paint = g.createLinearGradient(0, from, 0, to);
    for (const [at, colour] of stops) paint.addColorStop(at, colour);
    return paint;
  };
  g.fillStyle = "#0e1f35"; g.fillRect(0, 0, W, H);
  g.drawImage(far, 0, cityTop, W, cityHeight);
  g.fillStyle = fade(0, H, [[0, "#0e1f35"], [0.3, "rgb(14 31 53 / 0.86)"], [0.62, "rgb(14 31 53 / 0.45)"], [1, "rgb(14 31 53 / 0.3)"]]); g.fillRect(0, 0, W, H);

  const boards = street?.boards ?? [];
  const gap = 2 * U, side = 5 * U, w = (W - side * 2 - gap * 3) / 4, edge = 0.6 * U, h = (w - edge * 2) / 1.45 + edge * 2, top = H * 0.43;
  for (const [i, board] of boards.entries()) {
    const x = side + (w + gap) * i, face = { x: x + edge, y: top + edge, w: w - edge * 2, h: h - edge * 2 };
    g.fillStyle = "#3d5169"; for (const at of [0.22, 0.74]) g.fillRect(x + w * at, top + h, 0.9 * U, 13 * U);
    g.save();
    if (board.best) {
      const glow = g.createRadialGradient(x + w / 2, top + h / 2, w * 0.3, x + w / 2, top + h / 2, w * 0.8);
      glow.addColorStop(0, "rgb(255 240 205 / 0.5)"); glow.addColorStop(1, "rgb(255 240 205 / 0)");
      g.fillStyle = glow; g.fillRect(x - w, top - w, w * 3, h + w * 2);
    }
    g.shadowColor = "rgb(6 14 26 / 0.5)"; g.shadowBlur = 2.6 * U; g.shadowOffsetY = 1.4 * U;
    g.fillStyle = fade(top, top + h, [[0, "#42566f"], [1, "#1b2c43"]]); g.fillRect(x, top, w, h);
    g.restore();
    g.fillStyle = board.best ? "#fff6dc" : "#8fa0b2"; for (const at of [0.22, 0.66]) g.fillRect(x + w * at, top - 0.6 * U, w * 0.12, 0.6 * U);

    g.fillStyle = "#13243a"; g.fillRect(face.x, face.y, face.w, face.h);
    if (board.got === null) {
      g.strokeStyle = "#7f90a2"; g.lineWidth = 3; g.setLineDash([12, 9]); g.strokeRect(face.x + 3, face.y + 3, face.w - 6, face.h - 6); g.setLineDash([]);
      g.fillStyle = "#d8e0e7"; g.font = font(400, 29); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Sales not recorded", face.x + face.w / 2, face.y + face.h / 2);
    } else {
      const poster = canvas(Math.round(face.w), Math.round(face.h));
      const art = artOf(board.name);
      await drawArt(poster.g, board.best ? art : { ...art, name: "" }, 0, 0, poster.element.width, poster.element.height);
      const lit = face.h * board.lit, edgeY = face.y + face.h - lit;
      g.globalAlpha = 0.2; g.drawImage(poster.element, face.x, face.y, face.w, face.h); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(face.x, edgeY, face.w, lit); g.clip(); g.drawImage(poster.element, face.x, face.y, face.w, face.h); g.restore();
      if (!board.best) { g.fillStyle = "#fff"; g.fillRect(face.x, edgeY - 2, face.w, 4); }
      const size = board.best ? 44 : 33, words = gotWords(board.got, street!.noun);
      g.font = font(600, size);
      const tw = g.measureText(words).width + size * 0.9, th = size * 1.65;
      const tagTop = board.best || board.lit >= 0.7 ? edgeY - th / 2 : edgeY - th - 14;
      g.fillStyle = board.best ? "#c7e86b" : "#fff"; g.beginPath(); g.roundRect(x + w / 2 - tw / 2, tagTop, tw, th, 14); g.fill();
      g.fillStyle = "#0e1f35"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(words, x + w / 2, tagTop + th / 2 + 2);
    }
    g.fillStyle = "#0b1829"; g.fillRect(x, top + h, w, 104);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillStyle = "#fff"; g.font = font(600, 31); line(g, board.name, x + 16, top + h + 44, w - 32);
    g.fillStyle = "#d8e0e7"; g.font = font(400, 27); line(g, board.note, x + 16, top + h + 82, w - 32);
  }

  const front = canvas(W, H);
  front.g.filter = "brightness(0.74)"; // Safari ignores this, and the city in front is then only a little brighter.
  front.g.drawImage(near, 0, cityTop, W, cityHeight);
  g.drawImage(front.element, 0, 0);
  g.fillStyle = fade(H * 0.8, H, [[0, "rgb(14 31 53 / 0)"], [1, "rgb(14 31 53 / 0.8)"]]); g.fillRect(0, H * 0.8, W, H * 0.2);
  return element.toDataURL("image/jpeg", 0.86);
}
