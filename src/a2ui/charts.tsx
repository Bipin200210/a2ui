import { useId, useMemo, useState } from "react";

export type Slice = { label: string; value: number; color?: string };
export type Point = { label: string; value: number };

/** Crimson-shade palette (primary #BE1230 first), alternating dark/light so neighbours stay distinct. */
const PALETTE = ["#BE1230", "#E0475F", "#F28B9B", "#8E0E24", "#FBC4CD", "#D96A7D", "#5E0918", "#F5A3B1"];

const clean = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
const fmt = (v: number, unit?: string) => `${Number.isInteger(v) ? v.toLocaleString() : v.toFixed(1)}${unit ? ` ${unit}` : ""}`;

function Frame({ title, children }: { title?: string; children: React.ReactNode }) {
    return (
        <div className="la-card">
            {title ? <div className="la-title">{title}</div> : null}
            {children}
        </div>
    );
}

function Legend({ items, total, unit }: { items: Array<Slice & { color: string }>; total: number; unit?: string }) {
    return (
        <ul className="la-legend">
            {items.map((s, i) => (
                <li key={i}>
                    <span className="la-swatch" style={{ background: s.color }} />
                    <span className="la-grow">{s.label}</span>
                    <span className="la-strong">{fmt(s.value, unit)}</span>
                    <span className="la-sub">{total ? Math.round((s.value / total) * 100) : 0}%</span>
                </li>
            ))}
        </ul>
    );
}

/** Pie (inner=0) or donut (inner>0) chart built from SVG arc paths. */
export function RadialChart({ title, unit, data, donut, centerLabel }: {
    title?: string; unit?: string; data: Slice[]; donut?: boolean; centerLabel?: string;
}) {
    const [hover, setHover] = useState<number | null>(null);
    const items = data.map((d, i) => ({ ...d, value: clean(d.value), color: d.color || PALETTE[i % PALETTE.length] }));
    const total = items.reduce((a, b) => a + b.value, 0);
    const R = 50, r = donut ? 31 : 0, c = 56;
    let angle = -Math.PI / 2;
    const arcs = items.map((s) => {
        const sweep = total ? (s.value / total) * Math.PI * 2 : 0;
        const a0 = angle, a1 = angle + sweep;
        angle = a1;
        const large = sweep > Math.PI ? 1 : 0;
        const p = (rad: number, a: number) => `${c + rad * Math.cos(a)},${c + rad * Math.sin(a)}`;
        if (sweep >= Math.PI * 2 - 1e-6) {
            // full circle: two half arcs
            return donut
                ? `M${p(R, a0)} A${R},${R} 0 1 1 ${p(R, a0 + Math.PI)} A${R},${R} 0 1 1 ${p(R, a0)} M${p(r, a0)} A${r},${r} 0 1 0 ${p(r, a0 + Math.PI)} A${r},${r} 0 1 0 ${p(r, a0)} Z`
                : `M${p(R, a0)} A${R},${R} 0 1 1 ${p(R, a0 + Math.PI)} A${R},${R} 0 1 1 ${p(R, a0)} Z`;
        }
        return donut
            ? `M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z`
            : `M${c},${c} L${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} Z`;
    });
    const h = hover !== null ? items[hover] : null;
    return (
        <Frame title={title}>
            <div className="la-radial">
                <svg width="132" height="132" viewBox="0 0 112 112" role="img" aria-label={title || (donut ? "Donut chart" : "Pie chart")}>
                    {total === 0 ? <circle cx={c} cy={c} r={R} fill="#F1F5F9" /> : null}
                    {arcs.map((d, i) =>
                        items[i].value > 0 ? (
                            <path key={i} d={d} fill={items[i].color} fillRule="evenodd" stroke="#fff" strokeWidth="1.5"
                                className={hover !== null && hover !== i ? "la-dim" : ""}
                                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                                <title>{`${items[i].label}: ${fmt(items[i].value, unit)}`}</title>
                            </path>
                        ) : null
                    )}
                    {donut ? (
                        <>
                            <text x={c} y={c + 2} textAnchor="middle" className="la-donut-value">
                                {h ? fmt(h.value) : centerLabel || fmt(total)}
                            </text>
                            <text x={c} y={c + 15} textAnchor="middle" className="la-donut-label">
                                {h ? h.label : centerLabel ? "" : "Total"}
                            </text>
                        </>
                    ) : null}
                </svg>
                <Legend items={items} total={total} unit={unit} />
            </div>
        </Frame>
    );
}

export function BarChart({ title, unit, data }: { title?: string; unit?: string; data: Slice[] }) {
    const items = data.map((d, i) => ({ ...d, value: clean(d.value), color: d.color, i }));
    const max = Math.max(...items.map((d) => d.value), 0) || 1;
    return (
        <Frame title={title}>
            <div className="la-bars" role="img" aria-label={title || "Bar chart"}>
                {items.map((d) => (
                    <div key={d.i} className="la-bar-col" title={`${d.label}: ${fmt(d.value, unit)}`}>
                        <span className="la-bar-val">{fmt(d.value)}</span>
                        <div className="la-bar-track">
                            <div className="la-bar" style={{ height: `${(d.value / max) * 100}%`, ...(d.color ? { background: d.color } : {}) }} />
                        </div>
                        <span className="la-bar-label">{d.label}</span>
                    </div>
                ))}
            </div>
            {unit ? <div className="la-sub la-unit">Values in {unit}</div> : null}
        </Frame>
    );
}

/** Line graph; with `area` the region under the line is filled. */
export function LineChart({ title, unit, data, area }: { title?: string; unit?: string; data: Point[]; area?: boolean }) {
    const [hover, setHover] = useState<number | null>(null);
    const gid = `la-g${useId().replace(/:/g, "")}`;
    const W = 320, H = 150, L = 34, R = 310, T = 14, B = 118;
    const { geo, min, max } = useMemo(() => {
        const vals = data.map((p) => (typeof p.value === "number" && Number.isFinite(p.value) ? p.value : 0));
        // Fit the axis to the data (with padding) so trends stay visible;
        // keep 0 as the floor only when the data already sits near it.
        const dMax = Math.max(...vals), dMin = Math.min(...vals);
        const pad = (dMax - dMin) * 0.15 || Math.abs(dMax) * 0.1 || 1;
        const hi = dMax + pad;
        const lo = dMin >= 0 && dMin - pad <= 0 ? 0 : dMin - pad;
        const span = hi - lo || 1;
        const step = data.length > 1 ? (R - L) / (data.length - 1) : 0;
        return {
            geo: data.map((p, i) => ({ x: data.length > 1 ? L + i * step : (L + R) / 2, y: B - ((vals[i] - lo) / span) * (B - T), p, v: vals[i] })),
            min: lo, max: hi,
        };
    }, [data]);
    const line = geo.map((g) => `${g.x},${g.y}`).join(" ");
    const fill = geo.length > 1 ? `M${geo[0].x},${B} L${geo.map((g) => `${g.x},${g.y}`).join(" L")} L${geo[geo.length - 1].x},${B} Z` : "";
    const every = Math.max(1, Math.ceil(data.length / 7));
    const tip = hover ?? (geo.length ? geo.length - 1 : null);
    return (
        <Frame title={title}>
            <div className="la-chart">
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title || (area ? "Area chart" : "Line chart")}>
                    {area ? (
                        <defs>
                            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stopColor="#BE1230" stopOpacity="0.28" />
                                <stop offset="1" stopColor="#BE1230" stopOpacity="0.02" />
                            </linearGradient>
                        </defs>
                    ) : null}
                    {[0, 0.5, 1].map((f) => {
                        const y = B - f * (B - T);
                        return (
                            <g key={f}>
                                <line x1={L} x2={R} y1={y} y2={y} className="la-grid" />
                                <text x={L - 6} y={y + 3} textAnchor="end" className="la-axis">{fmt(+(min + f * (max - min)).toFixed(1))}</text>
                            </g>
                        );
                    })}
                    {area && fill ? <path d={fill} fill={`url(#${gid})`} /> : null}
                    <polyline points={line} fill="none" className="la-line" />
                    {geo.map((g, i) => (
                        <circle key={i} cx={g.x} cy={g.y} r={tip === i ? 5 : area ? 0 : 3.5} className="la-dot" />
                    ))}
                    {geo.map((g, i) => (
                        <rect key={`h${i}`} x={g.x - 12} y={T - 8} width={24} height={B - T + 16} fill="transparent"
                            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
                    ))}
                    {geo.map((g, i) =>
                        i % every === 0 ? <text key={`t${i}`} x={g.x} y={H - 10} textAnchor="middle" className="la-axis">{g.p.label}</text> : null
                    )}
                </svg>
                {tip !== null && geo[tip] ? (
                    <div className="la-tip" style={{ left: `${(geo[tip].x / W) * 100}%`, top: `${(geo[tip].y / H) * 100}%` }}>
                        {geo[tip].p.label}: <b>{fmt(geo[tip].v, unit)}</b>
                    </div>
                ) : null}
            </div>
        </Frame>
    );
}
