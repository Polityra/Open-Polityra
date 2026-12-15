"use client";

// Equirectangular tracking map: draws the Natural Earth country basemap from
// /images/world-countries.json and plots live tracking points (aircraft,
// vessels) on a canvas. Hovering a point shows its label.
import { useEffect, useMemo, useRef, useState } from "react";

export interface TrackingPoint {
  lat: number;
  lon: number;
  kind: "aircraft" | "vessel" | "chokepoint";
  label: string;
}

interface GeoProperties {
  NAME?: string;
  NAME_LONG?: string;
  CONTINENT?: string;
}

interface Countries {
  features: {
    properties: GeoProperties;
    geometry: { type: string; coordinates: unknown };
  }[];
}

const KIND_COLORS: Record<TrackingPoint["kind"], string> = {
  aircraft: "#6688A0",
  vessel: "#176B67",
  chokepoint: "#B95353",
};

let countriesCache: Countries | null | "loading" = null;
let countriesPromise: Promise<Countries | null> | null = null;

function loadCountries(): Promise<Countries | null> {
  if (countriesCache && countriesCache !== "loading") {
    return Promise.resolve(countriesCache);
  }
  if (!countriesPromise) {
    countriesPromise = fetch("/images/world-countries.json")
      .then((response) => {
        if (!response.ok) throw new Error("unavailable");
        return response.json() as Promise<Countries>;
      })
      .then((data) => {
        countriesCache = data;
        return data;
      })
      .catch(() => {
        countriesCache = null;
        return null;
      });
  }
  return countriesPromise;
}

interface Projected {
  x: number;
  y: number;
}

export default function TrackingMap({
  points,
  height = 420,
  className,
}: {
  points: TrackingPoint[];
  height?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [countries, setCountries] = useState<Countries | null>(null);
  const [hover, setHover] = useState<{ point: TrackingPoint; left: number; top: number } | null>(null);
  const projectedRef = useRef<{ point: TrackingPoint; x: number; y: number }[]>([]);

  useEffect(() => {
    let active = true;
    void loadCountries().then((data) => {
      if (active) setCountries(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const pointKey = useMemo(
    () => points.map((p) => `${p.kind}:${p.label}:${p.lat.toFixed(3)}:${p.lon.toFixed(3)}`).join("|"),
    [points],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.parentElement?.clientWidth ?? 800;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.scale(dpr, dpr);

    const project = (lat: number, lon: number): Projected => ({
      x: ((lon + 180) / 360) * width,
      y: ((90 - lat) / 180) * height,
    });

    context.clearRect(0, 0, width, height);
    // Ocean.
    context.fillStyle = "#EAF0F4";
    context.fillRect(0, 0, width, height);

    if (countries) {
      context.fillStyle = "#F5F6F2";
      context.strokeStyle = "#CAD6D0";
      context.lineWidth = 0.5;
      for (const feature of countries.features) {
        const geometry = feature.geometry;
        const polygons: number[][][][] =
          geometry.type === "Polygon"
            ? [geometry.coordinates as number[][][]]
            : geometry.type === "MultiPolygon"
              ? (geometry.coordinates as number[][][][])
              : [];
        for (const polygon of polygons) {
          context.beginPath();
          for (const ring of polygon) {
            ring.forEach(([lon, lat], index) => {
              const { x, y } = project(lat, lon);
              if (index === 0) context.moveTo(x, y);
              else context.lineTo(x, y);
            });
            context.closePath();
          }
          context.fill();
          context.stroke();
        }
      }
    }

    // Points.
    const projected: { point: TrackingPoint; x: number; y: number }[] = [];
    for (const point of points) {
      const { x, y } = project(point.lat, point.lon);
      projected.push({ point, x, y });
      context.beginPath();
      context.arc(x, y, point.kind === "chokepoint" ? 4 : 3, 0, Math.PI * 2);
      context.fillStyle = KIND_COLORS[point.kind];
      context.fill();
      if (point.kind === "chokepoint") {
        context.beginPath();
        context.arc(x, y, 7, 0, Math.PI * 2);
        context.strokeStyle = KIND_COLORS.chokepoint;
        context.lineWidth = 1;
        context.stroke();
      }
    }
    projectedRef.current = projected;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countries, pointKey, height]);

  function onMove(event: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    let best: { point: TrackingPoint; x: number; y: number } | null = null;
    let bestDistance = 10;
    for (const candidate of projectedRef.current) {
      const distance = Math.hypot(candidate.x - mx, candidate.y - my);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = candidate;
      }
    }
    setHover(
      best
        ? {
            point: best.point,
            left: Math.max(4, Math.min(best.x + 10, rect.width - 190)),
            top: Math.max(4, Math.min(best.y + 10, rect.height - 40)),
          }
        : null,
    );
  }

  return (
    <div className={className ?? "relative"}>
      <canvas
        ref={canvasRef}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        className="w-full rounded-lg"
        role="img"
        aria-label="Tracking map with live positions"
      />
      {hover ? (
        <div
          className="pointer-events-none absolute z-10 max-w-64 rounded-lg bg-[#172B32]/90 px-2.5 py-1.5 font-mono text-[10px] leading-4 text-white shadow-lg"
          style={{ left: hover.left, top: hover.top }}
        >
          {hover.point.label}
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-[10px] tracking-wider text-neutral-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLORS.aircraft }} />
          AIRCRAFT
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLORS.vessel }} />
          VESSELS
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full ring-2 ring-[#B95353]/40" style={{ background: KIND_COLORS.chokepoint }} />
          CHOKEPOINT
        </span>
        <span className="ml-auto">{points.length} PLOTS</span>
      </div>
    </div>
  );
}
