'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';
import { clampZoom, fitPoints, MAX_ZOOM, MIN_ZOOM, project, screenPosition, TEHRAN, unproject, type MapPoint } from '../lib/map-geometry';
import { AdminIcon } from './AdminIcon';

export type OutletMarker = MapPoint & { id: string; name: string; kind: 'store' | 'distributor'; isActive: boolean };
const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export function OutletMap({ markers, selectedId, onSelect, picked, onPick, focus }: {
  markers: readonly OutletMarker[]; selectedId?: string; onSelect?: (id: string) => void;
  picked?: MapPoint | null; onPick?: (point: MapPoint) => void; focus?: MapPoint | null;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState({ ...TEHRAN, zoom: 11 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [touchPan, setTouchPan] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [retry, setRetry] = useState(0);
  const drag = useRef<{ id: number; x: number; y: number; center: { x: number; y: number }; zoom: number; moved: boolean } | null>(null);
  const pendingFrame = useRef(0);
  const boundsKey = markers.map(p => `${p.id}:${p.latitude}:${p.longitude}`).join('|');

  useEffect(() => {
    if (!element.current) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element.current);
    return () => { observer.disconnect(); cancelAnimationFrame(pendingFrame.current); };
  }, []);

  useEffect(() => {
    if (size.width && !onPick) setView(fitPoints(markers, size.width, size.height));
    // The key tracks actual marker positions, without resetting the map on unrelated renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, size.width, size.height, !!onPick]);

  useEffect(() => {
    if (focus) setView(previous => ({ ...focus, zoom: Math.max(14, previous.zoom) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.latitude, focus?.longitude]);

  const changeZoom = useCallback((delta: number) => setView(previous => ({ ...previous, zoom: clampZoom(previous.zoom + delta) })), []);
  useEffect(() => {
    const root = element.current;
    if (!root) return;
    const wheel = (event: WheelEvent) => {
      // Ordinary wheel/touch scrolling keeps moving the page.
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      if (Math.abs(event.deltaY) > 2) changeZoom(event.deltaY < 0 ? 1 : -1);
    };
    root.addEventListener('wheel', wheel, { passive: false });
    return () => root.removeEventListener('wheel', wheel);
  }, [changeZoom]);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || (event.target as Element).closest('button, a') || drag.current) return;
    const current = viewRef.current;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, center: project(current, current.zoom), zoom: current.zoom, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (Math.hypot(dx, dy) > 5) current.moved = true;
    if (!current.moved) return;
    cancelAnimationFrame(pendingFrame.current);
    pendingFrame.current = requestAnimationFrame(() => setView({ ...unproject(current.center.x - dx, current.center.y - dy, current.zoom), zoom: current.zoom }));
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    cancelAnimationFrame(pendingFrame.current);
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (current.moved) setView({ ...unproject(current.center.x - dx, current.center.y - dy, current.zoom), zoom: current.zoom });
    else if (onPick) {
      const rect = event.currentTarget.getBoundingClientRect();
      const center = project(viewRef.current, current.zoom);
      onPick(unproject(center.x + event.clientX - rect.left - rect.width / 2, center.y + event.clientY - rect.top - rect.height / 2, current.zoom));
    }
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const pan: Record<string, [number, number]> = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] };
    if (event.key in pan) {
      event.preventDefault();
      const [dx, dy] = pan[event.key];
      setView(previous => { const center = project(previous, previous.zoom); return { ...unproject(center.x + dx, center.y + dy, previous.zoom), zoom: previous.zoom }; });
    } else if (event.key === '+' || event.key === '=') { event.preventDefault(); changeZoom(1); }
    else if (event.key === '-') { event.preventDefault(); changeZoom(-1); }
    else if (event.key === 'Enter' && onPick) { event.preventDefault(); onPick(view); }
  }

  const center = project(view, view.zoom);
  const left = center.x - size.width / 2, top = center.y - size.height / 2;
  const count = 2 ** view.zoom;
  const tiles: { x: number; y: number; url: string; left: number; top: number }[] = [];
  if (size.width) for (let y = Math.max(0, Math.floor(top / 256)); y <= Math.min(count - 1, Math.floor((top + size.height) / 256)); y++) {
    for (let x = Math.floor(left / 256); x <= Math.floor((left + size.width) / 256); x++) {
      const tileX = ((x % count) + count) % count;
      tiles.push({ x, y, left: x * 256 - left, top: y * 256 - top, url: TILE_URL.replace('{z}', String(view.zoom)).replace('{x}', String(tileX)).replace('{y}', String(y)) });
    }
  }
  const pickPosition = picked ? screenPosition(picked, view, view.zoom, size.width, size.height) : null;

  return <div className="outlet-map-wrap">
    <div ref={element} className="outlet-map" data-touch-pan={touchPan || undefined} data-picker={!!onPick || undefined} role="region" aria-label={onPick ? 'انتخاب موقعیت مرکز روی نقشه' : 'نقشهٔ مراکز فروش'} aria-describedby={onPick ? 'outlet-picker-help' : 'outlet-map-help'} tabIndex={0}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { drag.current = null; cancelAnimationFrame(pendingFrame.current); }} onKeyDown={key}>
      <svg className="outlet-map__tiles" width="100%" height="100%" aria-hidden="true">
        {tiles.map(tile => <image key={`${retry}:${view.zoom}:${tile.x}:${tile.y}`} href={tile.url} x={tile.left} y={tile.top} width="256" height="256" onError={() => setTileError(true)} />)}
      </svg>
      {markers.map((marker, index) => {
        const position = screenPosition(marker, view, view.zoom, size.width, size.height);
        if (position.x < -25 || position.y < -25 || position.x > size.width + 25 || position.y > size.height + 25) return null;
        return <button key={marker.id} type="button" className="outlet-map__marker" data-kind={marker.kind} data-inactive={!marker.isActive || undefined} style={{ left: position.x, top: position.y }} aria-label={`${marker.name}، ${marker.kind === 'store' ? 'فروشگاه' : 'مرکز پخش'}`} aria-pressed={marker.id === selectedId} title={marker.name} onClick={() => onSelect?.(marker.id)}><span>{(index + 1).toLocaleString('fa-IR')}</span></button>;
      })}
      {pickPosition && <span className="outlet-map__picked" style={{ left: pickPosition.x, top: pickPosition.y }} aria-hidden="true"><AdminIcon name="location" size={25} /></span>}
      {onPick && <span className="outlet-map__crosshair" aria-hidden="true" />}
      <div className="outlet-map__controls">
        <button type="button" aria-label="بزرگ‌نمایی نقشه" disabled={view.zoom >= MAX_ZOOM} onClick={() => changeZoom(1)}><AdminIcon name="plus" size={19} /></button>
        <button type="button" aria-label="کوچک‌نمایی نقشه" disabled={view.zoom <= MIN_ZOOM} onClick={() => changeZoom(-1)}><AdminIcon name="minus" size={19} /></button>
        <button type="button" aria-label={onPick ? 'بازگشت به موقعیت انتخاب‌شده' : 'نمایش همهٔ مراکز روی نقشه'} onClick={() => setView(onPick ? { ...(picked ?? TEHRAN), zoom: picked ? 14 : 11 } : fitPoints(markers, size.width, size.height))}><AdminIcon name="locate" size={18} /></button>
      </div>
      <button className="outlet-map__touch" type="button" aria-pressed={touchPan} onClick={() => setTouchPan(value => !value)}><AdminIcon name="move" size={16} />{touchPan ? 'پایان جابه‌جایی' : 'جابه‌جایی نقشه'}</button>
      <a className="outlet-map__attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" dir="ltr">© OpenStreetMap contributors</a>
    </div>
    {tileError && <div className="outlet-map__error" role="status">پس‌زمینهٔ نقشه بارگیری نشد. اتصال اینترنت را بررسی کنید.<button type="button" onClick={() => { setTileError(false); setRetry(value => value + 1); }}>تلاش دوباره</button></div>}
    <p className="outlet-map__help" id={onPick ? 'outlet-picker-help' : 'outlet-map-help'}>{onPick ? 'برای تعیین موقعیت روی نقشه بزنید؛ مختصات را هم می‌توانید وارد کنید.' : 'هر نشان یک مرکز است؛ برای دیدن مشخصات آن را انتخاب کنید.'}<span>زوم با دکمه‌ها یا Ctrl + اسکرول · جابه‌جایی با کلیدهای جهت{onPick && ' · Enter برای انتخاب مرکز نقشه'}</span></p>
  </div>;
}
