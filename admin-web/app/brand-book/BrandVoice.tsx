'use client';

import { useState } from 'react';

const dimensions = [
  { name: 'گرم', level: 5, guidance: 'با لحنی نزدیک و محترمانه بنویس. یک موقعیت آشنا را توصیف کن تا خواننده خودش را در روایت ببیند.' },
  { name: 'راوی', level: 5, guidance: 'از یک جزئیات واقعی شروع کن، مثل نام یک بندر، شیوهٔ صید یا لحظه‌ای کنار سفره.' },
  { name: 'معاصر', level: 4, guidance: 'کوتاه و روشن بنویس. کاربرد طعم را به عادت‌های امروز، مثل یک ناهار سریع در محل کار، پیوند بده.' },
  { name: 'کنجکاو', level: 4, guidance: 'راه کشف را باز بگذار. از مخاطب بپرس این طعم را با چه ترکیبی امتحان می‌کند.' },
  { name: 'انتخاب‌گر', level: 4, guidance: 'یک دلیل مشخص برای انتخاب بده. جزئیات طعم یا کاربرد آن را دقیق و بی‌اغراق بیان کن.' },
];

const steps = [1, 2, 3, 4, 5];
const center = 100;
const radius = 81;
const levelFormat = new Intl.NumberFormat('fa-IR');
type Point = [x: number, y: number];

function point(axis: number, level: number): Point {
  const angle = (axis / dimensions.length) * Math.PI * 2 - Math.PI / 2;
  return [center + Math.cos(angle) * radius * level / 5, center + Math.sin(angle) * radius * level / 5];
}

function roundedContour(points: Point[]) {
  const segments = points.map(([x, y], index) => {
    const [previousX, previousY] = points[(index + points.length - 1) % points.length];
    const [nextX, nextY] = points[(index + 1) % points.length];
    const [followingX, followingY] = points[(index + 2) % points.length];
    const smoothing = .12;
    const start = [x + (nextX - previousX) * smoothing, y + (nextY - previousY) * smoothing];
    const end = [nextX - (followingX - x) * smoothing, nextY - (followingY - y) * smoothing];
    return `C ${start.join(',')} ${end.join(',')} ${nextX},${nextY}`;
  });
  return `M ${points[0].join(',')} ${segments.join(' ')} Z`;
}

const rings = steps.map(level => roundedContour(dimensions.map((_, axis) => point(axis, level))));
const voicePoints = dimensions.map(({ level }, axis) => point(axis, level));
const voiceShape = roundedContour(voicePoints);

export function BrandVoice() {
  const [selected, setSelected] = useState(0);
  const [x, y] = voicePoints[selected];

  return <section className="brand-voice" aria-labelledby="brand-voice-guide">
    <div className="brand-voice-heading">
      <h3 id="brand-voice-guide">نقشهٔ لحن ات‌مت</h3>
      <p>برای خواندن راهنمای هر ویژگی، نام آن را انتخاب کنید.</p>
    </div>
    <div className="brand-voice-layout">
      <svg className="brand-voice-radar" viewBox="-22 -6 244 207" role="img" aria-label={dimensions.map(({ name, level }) => `${name} ${levelFormat.format(level)} از ۵`).join('، ')}>
        {rings.map((path, index) => <path className="brand-voice-ring" key={path} data-outer={index === rings.length - 1 || undefined} d={path} />)}
        <path className="brand-voice-shape" d={voiceShape} />
        {dimensions.map(({ name }, axis) => {
          const [dotX, dotY] = voicePoints[axis];
          return <circle className="brand-voice-point" key={name} cx={dotX} cy={dotY} r="2.8" />;
        })}
        <circle className="brand-voice-point-active" cx={x} cy={y} r="4.5" />
        {dimensions.map(({ name }, axis) => {
          const [labelX, labelY] = point(axis, 5.87);
          return <text className="brand-voice-axis" key={name} x={labelX} y={labelY + 4} data-selected={axis === selected}>{name}</text>;
        })}
      </svg>
      <div className="brand-voice-notes">
        <div className="admin-tag-strip" role="group" aria-label="ویژگی‌های لحن">
          {dimensions.map(({ name }, axis) => <button key={name} className="admin-tag" type="button" aria-pressed={axis === selected} onClick={() => setSelected(axis)}>
            {name}
          </button>)}
        </div>
        <div className="brand-voice-guidance" aria-live="polite">
          <p key={selected}><span className="sr-only">{dimensions[selected].name}. </span>{dimensions[selected].guidance}</p>
        </div>
      </div>
    </div>
  </section>;
}
