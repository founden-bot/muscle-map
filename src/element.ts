/**
 * <muscle-map view="front" highlight="chest:1, triceps:0.6"></muscle-map>
 *
 * The muscle map as a tag of its own, for a page without a framework. `highlight` is a list as above or JSON. It sends the event
 * "muscle-select" with { id, name, side } when a muscle is pressed. With the attribute `pressable` the keyboard reaches the muscles too:
 * one stop for the Tab key, the arrows from muscle to muscle, Enter to press.
 */
import { back } from "./back.js";
import { front } from "./front.js";
import { muscleMapSvg, regionName, type BodyMap, type Highlight } from "./core.js";

const read = (text: string | null): Highlight => {
  if (!text) return {};
  if (text.trim().startsWith("{")) return JSON.parse(text) as Highlight;
  return Object.fromEntries(text.split(",").map((p) => p.split(":").map((x) => x.trim())).filter((p) => p[0]).map(([k, v]) => [k, v === undefined || v === "" ? 1 : Number.isNaN(Number(v)) ? v : Number(v)]));
};

const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

export class MuscleMapElement extends Base {
  static observedAttributes = ["view", "highlight", "colors", "max", "base", "body", "line", "relief", "label", "pressable"];
  #map: BodyMap | null = null;
  /** Another map than the two views of the package: a map of the kit. */
  get map(): BodyMap { return this.#map ?? (this.getAttribute("view") === "back" ? back : front); }
  set map(m: BodyMap) { this.#map = m; this.draw(); }
  connectedCallback() {
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const press = (el: Element) => {
      const id = el.id.match(/^(.+)-(left|right)$/);
      if (id) this.dispatchEvent(new CustomEvent("muscle-select", { bubbles: true, detail: { id: id[1], side: id[2], name: regionName(id[1]) } }));
    };
    root.addEventListener("click", (e) => press(e.target as Element));
    root.addEventListener("keydown", (event) => {
      const e = event as KeyboardEvent, el = e.target as SVGElement;
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const all = [...root.querySelectorAll<SVGElement>("path[id]")];
      if (e.key === "Enter" || e.key === " ") press(el);
      else if (by) all[(all.indexOf(el) + by + all.length) % all.length]?.focus();
      else return;
      e.preventDefault();
    });
    this.draw();
  }
  attributeChangedCallback() { this.draw(); }
  private draw() {
    if (!this.shadowRoot) return;
    const held = this.shadowRoot.activeElement?.id;
    const at = (n: string) => this.getAttribute(n) ?? undefined;
    const svg = muscleMapSvg(this.map, { highlight: read(this.getAttribute("highlight")), colors: at("colors")?.split(",").map((c) => c.trim()), max: Number(at("max") ?? 1) || 1, base: at("base"), body: at("body"), line: at("line"), relief: at("relief"), title: at("label") });
    this.shadowRoot.innerHTML = `<style>:host{display:inline-block;width:240px}svg{display:block;width:100%;height:auto}image{pointer-events:none}</style>${svg}`;
    if (this.getAttribute("pressable") === null) return;
    this.shadowRoot.querySelector("svg")?.setAttribute("role", "group");
    this.shadowRoot.querySelectorAll<SVGElement>("path[id]").forEach((el, i) => {
      const [, id, side] = el.id.match(/^(.+)-(left|right)$/) ?? [];
      for (const [k, v] of Object.entries({ role: "button", tabindex: i ? "-1" : "0", "aria-label": `${regionName(id)}, ${side}`, style: "cursor:pointer;outline-offset:2px" })) el.setAttribute(k, v);
      if (el.id === held) el.focus();
    });
  }
}

if (typeof customElements !== "undefined" && !customElements.get("muscle-map")) customElements.define("muscle-map", MuscleMapElement);
