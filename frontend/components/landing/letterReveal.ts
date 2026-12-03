export type RGB = [number, number, number];

export interface RevealChar {
  el: HTMLSpanElement;
  isHighlight: boolean;
}

const HIGHLIGHT_RGB: RGB = [91, 124, 240]; // #5b7cf0

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function splitElementChars(root: HTMLElement): RevealChar[] {
  const chars: RevealChar[] = [];

  const processNode = (node: ChildNode, targetParent: Node, isHighlight: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || "";
      // Split into words and whitespace tokens so words never wrap mid-word
      const tokens = text.split(/(\s+)/);
      for (const token of tokens) {
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          targetParent.appendChild(document.createTextNode(token));
        } else {
          const wordSpan = document.createElement("span");
          wordSpan.className = "rw";
          for (const ch of token) {
            const charSpan = document.createElement("span");
            charSpan.className = "rc";
            charSpan.textContent = ch;
            wordSpan.appendChild(charSpan);
            chars.push({ el: charSpan, isHighlight });
          }
          targetParent.appendChild(wordSpan);
        }
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el.tagName === "BR") {
        targetParent.appendChild(document.createElement("br"));
      } else {
        const nextHighlight = isHighlight || el.classList.contains("hl");
        const children = Array.from(el.childNodes);
        for (const child of children) {
          processNode(child, targetParent, nextHighlight);
        }
      }
    }
  };

  const originalNodes = Array.from(root.childNodes);
  const frag = document.createDocumentFragment();
  for (const node of originalNodes) {
    processNode(node, frag, false);
  }
  root.innerHTML = "";
  root.appendChild(frag);
  return chars;
}

export function paintChars(
  chars: RevealChar[],
  p: number,
  spread: number,
  finalRgb: RGB,
  accentRgb: RGB,
  ghostRgb: RGB
) {
  const n = chars.length || 1;
  for (let i = 0; i < chars.length; i++) {
    const { el, isHighlight } = chars[i];
    const t = clamp01((p * (1 + spread) - i / n) / spread);

    let opacity: number;
    let blur: number;
    let rgb: RGB;

    if (t <= 0) {
      opacity = 0;
      blur = 8;
      rgb = ghostRgb;
    } else if (t < 0.35) {
      const u = t / 0.35;
      opacity = u;
      blur = 8 - 6.5 * u; // 8 -> 1.5
      rgb = ghostRgb;
    } else if (t < 0.7) {
      const u = (t - 0.35) / 0.35;
      opacity = 1;
      blur = 1.5 * (1 - u); // 1.5 -> 0
      rgb = mixRgb(ghostRgb, accentRgb, u);
    } else {
      const u = (t - 0.7) / 0.3;
      opacity = 1;
      blur = 0;
      const target = isHighlight ? HIGHLIGHT_RGB : finalRgb;
      rgb = mixRgb(accentRgb, target, u);
    }

    el.style.color = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${opacity.toFixed(3)})`;
    el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none";
  }
}
