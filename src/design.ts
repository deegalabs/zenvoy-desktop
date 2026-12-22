import { icon, mark } from "./icons.ts";
import { left, policy, requests, screens, segmentSize, spent, validCap, zats } from "./mock/model.ts";
import { sheet } from "./shell.ts";
import { button, div, h, heading, label, link, meter, more, p, planned, span, tag, tile, title } from "./ui.ts";

const colors = [
  ["Purple", "#B59AFF"], ["Night", "#0F1115"], ["Panel", "#171A21"], ["Raised", "#21252E"],
  ["Outline", "#828B9C"], ["Muted", "#ADB5C4"], ["Copy", "#D1D5DF"], ["Paper", "#F3F4F7"],
];

export function brand() {
  const art = h("img", "etching");
  art.src = "./brand.svg";
  art.alt = "";
  const hero = div("split brand-hero",
    div("stack gap-24", h("h1", "logo", mark(130), span("", "zenvoy", span("accent", "402"))),
      p("Shielded Zcash for agent payments.", "tagline"),
      div("row gap-24", div("tile", mark(32)), div("tile reverse", mark(32, true)),
        h("p", "small muted", "The Z leaves through the only opening.", h("br", ""), "Use the mark alone when space is tight."))),
    art);
  const palette = div("rule palette",
    div("split", label("01 / Colour"), p("Use purple for actions and progress. Pair status text with a symbol.", "small")),
    div("grid colors", ...colors.map(([name, hex]) =>
      div("", div("swatch " + name.toLowerCase()), h("b", "", name), div("mono muted small", hex)))));
  const typography = div("grid rule type",
    div("stack", label("02 / DM Sans"), div("type-title", "Payment rules"),
      h("p", "", "Display 72/80 · Title 40/48 · Section 24/32", h("br", ""), "Body 16/24 · Supporting text 15/24")),
    div("stack", label("03 / DM Mono"), div("mono type-number", zats(requests[1].amount)),
      h("p", "", "Commands and values 16/24", h("br", ""), "Labels 13/20 · 0.09 em tracking")),
    div("stack", label("04 / Geometry"),
      div("row sizes", ...[4, 8, 12, 16, 24, 32, 48].map(size => div("mini mono", span(""), String(size)))),
      h("p", "", "4 px grid · 10 px control radius", h("br", ""), "18 px panel radius")));
  return sheet("brand", hero, palette, typography,
    div("split rule symbols wrap",
      div("row", label("05 / Icons"), icon("approved", 16), icon("clock"), icon("lock", 24)),
      p("24-unit grid · 2-unit stroke · Inline 16 · Controls 20 · Feature 24 · Emphasis 40", "small muted")));
}

// Isolated typography and validation sample. No form, submission or policy binding.
function validationSample() {
  const caption = h("label", "", "Per-call cap");
  caption.htmlFor = "cap";
  const input = h("input", "mono");
  input.id = "cap";
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.setAttribute("aria-describedby", "reason");
  const reason = div("row small");
  reason.id = "reason";
  reason.setAttribute("role", "status");
  function validate() {
    const valid = validCap(input.value);
    input.setAttribute("aria-invalid", String(!valid));
    reason.replaceChildren(icon(valid ? "approved" : "warning"),
      valid ? "Valid amount in zats. This example saves no changes." : "Enter a whole number of zats greater than zero.");
  }
  input.value = "0";
  input.oninput = validate;
  validate();
  return div("sample", caption, div("split", input, span("mono muted", "zats")), reason);
}

export function components() {
  const pause = button("btn", icon("pause"), "Pause");
  pause.disabled = true;
  pause.setAttribute("aria-describedby", "inactive");
  const inactive = p("The service is already paused. Keyboard focus uses a 3 px Paper ring and a 4 px dark gap.", "small muted");
  inactive.id = "inactive";
  const actions = div("stack gap-24", div("label kicker", "Actions / default, focus, unavailable"),
    div("row gap-20 wrap", link("setup", "btn primary", "Continue", icon("forward")),
      link("policy", "btn focus", icon("policy"), "Check policy"), pause),
    inactive, div("rule"), div("label kicker", "Input / validation example"), validationSample(),
    div("rule"), div("label kicker", "Budget / rolling 24 hours"),
    div("split wrap", heading(zats(left) + " left"), span("mono small muted", zats(policy.daily) + " cap")), meter(),
    div("split small muted wrap", span("", zats(spent) + " spent"), span("", "Each segment represents " + zats(segmentSize))));
  const loading = div("panel row", tile("loading"),
    div("", h("h3", "", "Reading the ledger"), p("Spending totals will appear after verification.", "small")));
  loading.setAttribute("role", "status");
  const feedback = div("stack gap-24", div("label kicker", "Status / text and shape"),
    div("row wrap", tag("Approved"), tag("Refused"), tag("Pending"), tag("Paused"), tag("Not reachable"),
      tag("Not checked"), planned()), div("rule"),
    div("split wrap", span("tag", icon("network", 16), "Testnet · Test coins"),
      span("tag solid", icon("warning", 16), "Mainnet · Opt-in · Real funds")),
    h("section", "panel stack gap-16",
      div("split", tag("Refused"), span("mono small muted", requests[0].time + " UTC")), heading("Address mismatch"),
      p("The address from " + policy.site + " differs from the saved pin. Nothing was sent. Confirm the address with the seller independently."),
      div("", more("denied", "Review decision"))),
    loading, p("Announce progress politely. Reserve alerts for failures that require action.", "small muted"));
  return sheet("components",
    title(screens.components, "Owner examples · Pair each status with text and a symbol. Show the network beside the action.",
      tag("Testnet"), true), div("grid examples", actions, feedback));
}
