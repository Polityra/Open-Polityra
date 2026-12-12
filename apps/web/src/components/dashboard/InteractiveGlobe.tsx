"use client";

import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AviationAggregate } from "@polityra-atlas/api-client";

type Position = [number, number];
type Country = {
  properties: { NAME?: string; NAME_LONG?: string; CONTINENT?: string };
  geometry: { type: string; coordinates: Position[][][] | Position[][] };
};
type Countries = {
  features: Country[];
};
type Projection = { x: number; y: number; depth: number };

const rad = Math.PI / 180;

function project(lon: number, lat: number, centerLon: number, centerLat: number): Projection {
  const longitude = lon * rad;
  const latitude = lat * rad;
  const delta = longitude - centerLon;
  const cosLat = Math.cos(latitude);
  return {
    x: cosLat * Math.sin(delta),
    y: Math.cos(centerLat) * Math.sin(latitude) - Math.sin(centerLat) * cosLat * Math.cos(delta),
    depth:
      Math.sin(centerLat) * Math.sin(latitude) + Math.cos(centerLat) * cosLat * Math.cos(delta),
  };
}

function drawLine(
  context: CanvasRenderingContext2D,
  points: Position[],
  centerLon: number,
  centerLat: number,
  cx: number,
  cy: number,
  radius: number,
) {
  let active = false;
  let previous: Projection | null = null;
  let previousPosition: Position | null = null;
  let allVisible = true;
  for (const position of points) {
    const point = project(position[0], position[1], centerLon, centerLat);
    const visible = point.depth >= 0;
    allVisible &&= visible;
    if (previous && previousPosition && visible !== previous.depth >= 0) {
      const ratio = previous.depth / (previous.depth - point.depth);
      let lon = previousPosition[0] + (position[0] - previousPosition[0]) * ratio;
      const delta = position[0] - previousPosition[0];
      if (Math.abs(delta) > 180) {
        lon =
          previousPosition[0] +
          (position[0] - previousPosition[0] - Math.sign(delta) * 360) * ratio;
      }
      const horizon = project(
        lon,
        previousPosition[1] + (position[1] - previousPosition[1]) * ratio,
        centerLon,
        centerLat,
      );
      const x = cx + horizon.x * radius;
      const y = cy - horizon.y * radius;
      context[visible ? "moveTo" : "lineTo"](x, y);
      active = visible;
    }
    if (visible) {
      context[active ? "lineTo" : "moveTo"](cx + point.x * radius, cy - point.y * radius);
      active = true;
    }
    previous = point;
    previousPosition = position;
  }
  return allVisible;
}


function traceFillRing(
  context: CanvasRenderingContext2D,
  ring: Position[],
  centerLon: number,
  centerLat: number,
  cx: number,
  cy: number,
  radius: number,
) {
  // Skip rings that are completely on the back side
  const anyVisible = ring.some(
    ([lon, lat]) => project(lon, lat, centerLon, centerLat).depth >= 0,
  );
  if (!anyVisible) return;

  let started = false;
  for (let i = 1; i < ring.length; i++) {
    const [lon1, lat1] = ring[i - 1];
    const [lon2, lat2] = ring[i];
    // Split long edges so they follow the globe's curve
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(lon2 - lon1), Math.abs(lat2 - lat1)) / 2));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const p = project(lon1 + (lon2 - lon1) * t, lat1 + (lat2 - lat1) * t, centerLon, centerLat);
      let { x, y } = p;

      if (p.depth < 0) {
        // Push hidden points out to the edge of the globe
        const length = Math.hypot(x, y) || 1;
        x /= length;
        y /= length;
      }

      context[started ? "lineTo" : "moveTo"](cx + x * radius, cy - y * radius);
      started = true;
    }
  }
  context.closePath();
}


function unproject(x: number, y: number, centerLon: number, centerLat: number): Position | null {
  const distanceSquared = x * x + y * y;
  if (distanceSquared > 1) return null;
  const z = Math.sqrt(1 - distanceSquared);
  const eastX = -Math.sin(centerLon);
  const eastY = Math.cos(centerLon);
  const northX = -Math.sin(centerLat) * Math.cos(centerLon);
  const northY = -Math.sin(centerLat) * Math.sin(centerLon);
  const northZ = Math.cos(centerLat);
  const centerX = Math.cos(centerLat) * Math.cos(centerLon);
  const centerY = Math.cos(centerLat) * Math.sin(centerLon);
  const centerZ = Math.sin(centerLat);
  const worldX = x * eastX + y * northX + z * centerX;
  const worldY = x * eastY + y * northY + z * centerY;
  const worldZ = y * northZ + z * centerZ;
  return [
    ((Math.atan2(worldY, worldX) / rad + 540) % 360) - 180,
    Math.asin(Math.max(-1, Math.min(1, worldZ))) / rad,
  ];
}

const SIZE = 400; // higher is sharper but slower
const TW = 2048;
const TH = 1024;

function paintEarth(
  target: ImageData,
  texture: ImageData,
  centerLon: number,
  centerLat: number,
) {
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const point = unproject(
        ((px + 0.5) / SIZE) * 2 - 1,
        1 - ((py + 0.5) / SIZE) * 2,
        centerLon,
        centerLat,
      );
      if (!point) continue;
      const tx = Math.min(TW - 1, Math.floor(((point[0] + 180) / 360) * TW));
      const ty = Math.min(TH - 1, Math.floor(((90 - point[1]) / 180) * TH));
      const from = (ty * TW + tx) * 4;
      const to = (py * SIZE + px) * 4;
      for (let c = 0; c < 4; c++) target.data[to + c] = texture.data[from + c];
    }
  }
}


function pointInRing(point: Position, ring: Position[]): boolean {
  let inside = false;
  const [lon, lat] = point;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [xi, yi] = ring[index];
    const [xj, yj] = ring[previous];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function countryContains(feature: Country, point: Position): boolean {
  const polygons =
    feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates as Position[][]]
      : (feature.geometry.coordinates as Position[][][]);
  return polygons.some((polygon) => {
    if (!polygon[0] || !pointInRing(point, polygon[0])) return false;
    return !polygon.slice(1).some((hole) => pointInRing(point, hole));
  });
}

export default function InteractiveGlobe({ aggregate }: { aggregate: AviationAggregate | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotation = useRef({ longitude: 25, latitude: 18 });
  const zoom = useRef(1);
  const dragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const [countries, setCountries] = useState<Countries | null>(null);
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [countryHover, setCountryHover] = useState<{
    name: string;
    continent: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void fetch("/images/world-countries.json")
      .then((response) => {
        if (!response.ok) throw new Error("World geometry is unavailable.");
        return response.json() as Promise<Countries>;
      })
      .then((data) => {
        if (active) setCountries(data);
      })
      .catch(() => {
        if (active) setCountries(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const textureRef = useRef<ImageData | null>(null);

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      const c = document.createElement("canvas");
      c.width = TW;
      c.height = TH;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(image, 0, 0, TW, TH);
      textureRef.current = ctx.getImageData(0, 0, TW, TH);
    };
    image.src = "/images/earth.jpg";
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let animation = 0;
    let previous = performance.now();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const earth = document.createElement("canvas");
    earth.width = earth.height = SIZE;
    const earthContext = earth.getContext("2d")!;
    const pixels = earthContext.createImageData(SIZE, SIZE);

    const draw = (now: number) => {
      const elapsed = Math.min(40, now - previous);
      previous = now;
      if (!dragging.current && !paused && !reduceMotion) {
        rotation.current.longitude = (rotation.current.longitude + elapsed * 0.002) % 360;
      }
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(bounds.width * ratio));
      const height = Math.max(1, Math.round(bounds.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const w = bounds.width;
      const h = bounds.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.42 * zoom.current;
      const centerLon = rotation.current.longitude * rad;
      const centerLat = rotation.current.latitude * rad;

      context.clearRect(0, 0, w, h);
      context.save();
      context.shadowColor = "rgba(61, 105, 80, .25)";
      context.shadowBlur = 28;
      const ocean = context.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.4,
        radius * 0.05,
        cx,
        cy,
        radius,
      );
      ocean.addColorStop(0, "#edf6f0");
      ocean.addColorStop(0.52, "#cfdfd5");
      ocean.addColorStop(1, "#9db9aa");
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fillStyle = ocean;
      context.fill();
      context.restore();

      context.save();
      context.beginPath();
      context.arc(cx, cy, radius - 0.5, 0, Math.PI * 2);
      context.clip();
      if (textureRef.current) {
        paintEarth(pixels, textureRef.current, centerLon, centerLat);
        earthContext.putImageData(pixels, 0, 0);
        context.drawImage(earth, cx - radius, cy - radius, radius * 2, radius * 2);
      }
      context.fillStyle = "rgba(250,252,250,.32)";
      context.strokeStyle = "rgba(54, 92, 70, .17)";
      context.lineWidth = 0.6;
      for (const lat of [-60, -30, 0, 30, 60]) {
        context.beginPath();
        drawLine(
          context,
          Array.from({ length: 181 }, (_, index) => [index * 2 - 180, lat] as Position),
          centerLon,
          centerLat,
          cx,
          cy,
          radius,
        );
        context.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        context.beginPath();
        drawLine(
          context,
          Array.from({ length: 91 }, (_, index) => [lon, index * 2 - 90] as Position),
          centerLon,
          centerLat,
          cx,
          cy,
          radius,
        );
        context.stroke();
      }

      if (countries) {
        for (const feature of countries.features) {
          const polygons =
            feature.geometry.type === "Polygon"
              ? [feature.geometry.coordinates as Position[][]]
              : (feature.geometry.coordinates as Position[][][]);
          const hovered =
            countryHover?.name ===
            (feature.properties.NAME_LONG || feature.properties.NAME || "Country");

          for (const polygon of polygons) {
            // Fill
            context.beginPath();
            for (const ring of polygon) {
              traceFillRing(context, ring, centerLon, centerLat, cx, cy, radius);
            }
            context.fillStyle = hovered ? "rgba(64, 121, 77, .82)" : "rgba(70, 111, 86, .58)";
            context.fill("evenodd");

            // Outline (visible parts only)
            for (const ring of polygon) {
              context.beginPath();
              drawLine(context, ring, centerLon, centerLat, cx, cy, radius);
              context.strokeStyle = "rgba(34, 69, 47, .88)";
              context.lineWidth = 0.72;
              context.stroke();
            }
          }
        }
      }

      for (const position of aggregate?.positions ?? []) {
        const point = project(position.longitude, position.latitude, centerLon, centerLat);
        if (point.depth <= 0) continue;
        const x = cx + point.x * radius;
        const y = cy - point.y * radius;
        context.save();
        context.translate(x, y);
        context.beginPath();
        context.moveTo(0, -8);
        context.lineTo(2, -2);
        context.lineTo(7, 1);
        context.lineTo(7, 3);
        context.lineTo(2, 2);
        context.lineTo(1.5, 6);
        context.lineTo(3, 7);
        context.lineTo(3, 8);
        context.lineTo(0, 7);
        context.lineTo(-3, 8);
        context.lineTo(-3, 7);
        context.lineTo(-1.5, 6);
        context.lineTo(-2, 2);
        context.lineTo(-7, 3);
        context.lineTo(-7, 1);
        context.lineTo(-2, -2);
        context.closePath();
        context.fillStyle = "#245f38";
        context.fill();
        context.strokeStyle = "#f4fff7";
        context.lineWidth = 1;
        context.stroke();
        context.restore();
      }
      const shade = context.createRadialGradient(
        cx - radius * 0.4,
        cy - radius * 0.42,
        radius * 0.05,
        cx,
        cy,
        radius,
      );
      shade.addColorStop(0, "rgba(255,255,255,.2)");
      shade.addColorStop(0.65, "rgba(255,255,255,0)");
      shade.addColorStop(1, "rgba(17,38,25,.19)");
      context.fillStyle = shade;
      context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      context.restore();

      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.strokeStyle = "rgba(69, 113, 88, .55)";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(cx, cy, radius + 6, 0, Math.PI * 2);
      context.strokeStyle = "rgba(109, 147, 124, .15)";
      context.stroke();
      animation = requestAnimationFrame(draw);
    };
    animation = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animation);
  }, [aggregate, countries, countryHover?.name, paused]);

  function pointerPosition(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget;
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top, bounds };
  }

  function selectPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const { x, y, bounds } = pointerPosition(event);
    const radius = Math.min(bounds.width, bounds.height) * 0.42 * zoom.current;
    const centerLon = rotation.current.longitude * rad;
    const centerLat = rotation.current.latitude * rad;
    const geographicPoint = unproject(
      (x - bounds.width / 2) / radius,
      (bounds.height / 2 - y) / radius,
      centerLon,
      centerLat,
    );
    const feature = geographicPoint
      ? countries?.features.find((country) => countryContains(country, geographicPoint))
      : undefined;
    const countryName = feature?.properties.NAME_LONG || feature?.properties.NAME;
    setCountryHover((current) => {
      if (!countryName) return null;
      if (current?.name === countryName) return current;
      return {
        name: countryName,
        continent: feature?.properties.CONTINENT || "Region",
      };
    });
    let nearest: { latitude: number; longitude: number } | null = null;
    let nearestDistance = 12;
    for (const position of aggregate?.positions ?? []) {
      const point = project(position.longitude, position.latitude, centerLon, centerLat);
      if (point.depth <= 0) continue;
      const px = bounds.width / 2 + point.x * radius;
      const py = bounds.height / 2 - point.y * radius;
      const distance = Math.hypot(x - px, y - py);
      if (distance < nearestDistance) {
        nearest = position;
        nearestDistance = distance;
      }
    }
    setSelected(nearest);
  }

  return (
    <div className="relative h-full min-h-[370px] w-full touch-none sm:min-h-[490px]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        role="img"
        aria-label="Interactive globe showing reported aircraft positions. Drag to rotate and scroll to zoom. Icons do not indicate aircraft heading."
        onPointerDown={(event) => {
          dragging.current = true;
          lastPointer.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!dragging.current) {
            selectPoint(event);
            return;
          }
          const dx = event.clientX - lastPointer.current.x;
          const dy = event.clientY - lastPointer.current.y;
          rotation.current.longitude = (rotation.current.longitude - dx * 0.28) % 360;
          rotation.current.latitude = Math.max(
            -89.5,
            Math.min(89.5, rotation.current.latitude + dy * 0.22),
          );
          lastPointer.current = { x: event.clientX, y: event.clientY };
          setSelected(null);
          setCountryHover(null);
        }}
        onPointerUp={(event) => {
          dragging.current = false;
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        onWheel={(event) => {
          event.preventDefault();
          zoom.current = Math.max(0.72, Math.min(1.35, zoom.current - event.deltaY * 0.001));
        }}
      />
      <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-lg border border-[#d9e2dd] bg-white/95 shadow-sm">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => (zoom.current = Math.min(1.35, zoom.current + 0.12))}
          className="p-2 text-neutral-600 hover:bg-neutral-100"
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => (zoom.current = Math.max(0.72, zoom.current - 0.12))}
          className="border-t border-neutral-200 p-2 text-neutral-600 hover:bg-neutral-100"
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          aria-label={paused ? "Resume rotation" : "Pause rotation"}
          onClick={() => setPaused((value) => !value)}
          className="border-t border-neutral-200 p-2 text-neutral-600 hover:bg-neutral-100"
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
        <button
          type="button"
          aria-label="Reset globe view"
          onClick={() => {
            rotation.current = { longitude: 25, latitude: 18 };
            zoom.current = 1;
          }}
          className="border-t border-neutral-200 p-2 text-neutral-600 hover:bg-neutral-100"
        >
          <RotateCcw size={15} />
        </button>
      </div>
      {selected || countryHover ? (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded-md border border-neutral-200 bg-white px-3 py-2 text-xs shadow-lg">
          {selected ? (
            <>
              <strong>Reported aircraft position</strong>
              <span className="mt-1 block text-neutral-500">
                {Math.abs(selected.latitude).toFixed(4)}°{selected.latitude >= 0 ? "N" : "S"} /{" "}
                {Math.abs(selected.longitude).toFixed(4)}°{selected.longitude >= 0 ? "E" : "W"}
              </span>
            </>
          ) : (
            <>
              <strong>{countryHover?.name}</strong>
              <span className="mt-1 block text-neutral-500">{countryHover?.continent}</span>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
