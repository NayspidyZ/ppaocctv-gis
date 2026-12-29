export type MapStyleType = "normal" | "satellite" | "dark";

export const MAP_STYLE_OPTIONS: { value: MapStyleType; label: string }[] = [
  { value: "normal", label: "แผนที่" },
  { value: "satellite", label: "ดาวเทียม" },
  { value: "dark", label: "โหมดมืด" },
];

/**
 * Applies the selected base map layer (Normal, Satellite Hybrid with Thai labels, or Dark)
 * to a Longdo Map instance.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyMapBaseLayer(map: any, style: MapStyleType) {
  if (!map || typeof window === "undefined" || !window.longdo) return;

  map.Layers.clear();

  if (style === "satellite") {
    const satLayer = new window.longdo.Layer("google_satellite_hybrid", {
      type: window.longdo.LayerType.Custom,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      url: (_projection: any, tile: { u: number; v: number }, zoom: number) => {
        const sub = Math.abs(tile.u + tile.v) % 4;
        return `https://mt${sub}.google.com/vt/lyrs=y&hl=th&x=${tile.u}&y=${tile.v}&z=${zoom}`;
      },
      zoomRange: { min: 1, max: 20 },
    });
    map.Layers.setBase(satLayer);
    return;
  }

  if (style === "dark" && window.longdo.Layers.DARK) {
    map.Layers.setBase(window.longdo.Layers.DARK);
    return;
  }

  map.Layers.setBase(window.longdo.Layers.NORMAL);
}
