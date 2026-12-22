/*!
 * The path of the icon `setup` is that of `layers` in Feather (https://github.com/feathericons/feather):
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2013-2023 Cole Bemis
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

// Path data from the v5 boards, on their 24-unit grid.
const paths = {
  network: "M4 4h6v6H4zM14 14h6v6h-6zM10 7h7v7M7 10v7h7",
  forward: "M4 12h16m-7-7 7 7-7 7",
  code: "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16",
  refused: "M8 2h8l6 6v8l-6 6H8l-6-6V8zM8.5 8.5l7 7m0-7-7 7",
  overview: "M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z",
  payment: "M3 7h17m-5-5 5 5-5 5M21 17H4m5-5-5 5 5 5",
  policy: "M12 2c3 2 5 3 9 3v6c0 5-4 9-9 11-5-2-9-6-9-11V5c4 0 6-1 9-3Zm-4 9 3 3 5-5",
  setup: "M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5",
  terminal: "M4 5l7 7-7 7m9 0h8",
  docs: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14",
  active: "M2 12h5l3-8 4 16 3-8h5",
  pause: "M8 5v14m8-14v14",
  back: "M20 12H4m7 7-7-7 7-7",
  check: "m4 12 5 5L20 6",
  minus: "M5 12h14",
  warning: "M10.4 4a1.85 1.85 0 0 1 3.2 0l8.1 14a1.85 1.85 0 0 1-1.6 2.8H3.9A1.85 1.85 0 0 1 2.3 18zM12 9v4.5M12 17h.01",
  clock: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M12 6v6l4 2",
  pin: "M12 22s8-8 8-13a8 8 0 0 0-16 0c0 5 8 13 8 13Zm0-16a3 3 0 1 1 0 6 3 3 0 0 1 0-6",
  lock: "M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm2 0V7a5 5 0 0 1 10 0v3m-5 4v3",
  wallet: "M19 8V4H6a3 3 0 0 0-3 3v11a2 2 0 0 0 2 2h16V8H6a2 2 0 0 1-2-2m17 6h-5v4h5",
  chevron: "m9 6 6 6-6 6",
  approved: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M7.5 12l3 3 6-6",
  refresh: "M3 5v6h6m12 8v-6h-6M3 11a9 9 0 0 1 16-5m2 7a9 9 0 0 1-16 5",
  paused: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M9.5 8v8m5-8v8",
  record: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h5",
  loading: "M21 12a9 9 0 1 1-9-9m4 1 .5.2M20 7l.3.5",
  backup: "M14 14a6.2 6.2 0 1 0-4-4l-8 8v4h4v-3h3v-3h3zM16 7l1 1",
  unknown: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20M9 9a3 3 0 1 1 5 2c-1.5 1.2-2 1.4-2 3M12 17h.01",
  down: "m6 9 6 6 6-6",
};

export type Icon = keyof typeof paths;

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

function canvas(size: number, grid: number) {
  return svg("svg", {
    width: size, height: size, viewBox: "0 0 " + grid + " " + grid, fill: "none",
    "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
  });
}

export function icon(name: Icon, size = 20) {
  const image = canvas(size, 24);
  image.append(svg("path", { d: paths[name], stroke: "currentColor", "stroke-width": 2 }));
  return image;
}

export function mark(size: number, singleColor = false) {
  const image = canvas(size, 48);
  image.append(
    svg("path", {
      d: "M42 25V13a7 7 0 0 0-7-7H13a7 7 0 0 0-7 7v22a7 7 0 0 0 7 7h22a7 7 0 0 0 7-7",
      stroke: "currentColor", "stroke-width": 2.8,
    }),
    svg("path", {
      d: "M16 18h15L16 30h29", stroke: singleColor ? "currentColor" : "var(--accent)", "stroke-width": 3.5,
    }),
  );
  return image;
}

export function dial() {
  const image = canvas(132, 120);
  image.setAttribute("stroke-linecap", "butt");
  for (let tick = 0; tick < 60; tick++) {
    const major = tick % 5 === 0;
    image.append(svg("path", {
      d: major ? "M60 2v10" : "M60 2v5",
      transform: "rotate(" + tick * 6 + " 60 60)",
      stroke: major ? "var(--accent)" : "var(--edge)", "stroke-width": 1.5,
    }));
  }
  image.append(svg("circle", {
    cx: 60, cy: 60, r: 42, fill: "var(--accent)", "fill-opacity": 0.07,
    stroke: "var(--accent)", "stroke-width": 1.5,
  }));
  return image;
}
