import type { CSSProperties } from 'react';

const format = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });
// USDA SR28: NDB 20451 (white rice, cooked) and 01129 (hard-boiled egg).
const references = [
  { name: 'برنج سفید پخته', kcalPer100g: 130, portion: 150, detail: 'بدون روغن افزوده' },
  { name: 'تخم‌مرغ آب‌پز', kcalPer100g: 155, portion: 100, detail: 'بدون پوست؛ حدود دو تخم‌مرغ بزرگ' },
] as const;

export function EnergyComparison({ energy, serving }: { energy: string; serving: string }) {
  const productEnergy = Number(energy.replace(/[۰-۹]/g, n => String(n.charCodeAt(0) - 1776)).replace('٫', '.'));
  const rows = [
    { name: 'این طعم ات‌مت', grams: 60, kcal: productEnergy, detail: serving, product: true },
    ...references.map(item => ({ name: item.name, grams: item.portion, kcal: item.kcalPer100g * item.portion / 100, detail: item.detail, product: false })),
  ];
  const max = Math.max(...rows.map(row => row.kcal));

  return <div className="b-energy">
    <div className="b-energy__headline"><span>انرژی هر وعدهٔ ۶۰ گرمی</span><p><strong>{format.format(productEnergy)}</strong><span>کیلوکالری</span></p></div>
    <ol className="b-energy__comparison" aria-label="مقایسهٔ کالری غذاها">{rows.map(row => <li key={row.name} data-product={row.product || undefined}>
      <div className="b-energy__row"><div><strong>{row.name}</strong><span>{format.format(row.grams)} گرم</span></div><p><b>{format.format(row.kcal)}</b><small>کیلوکالری</small></p></div>
      <div className="b-energy__track" aria-hidden="true"><span style={{ '--energy-width': `${row.kcal / max * 100}%` } as CSSProperties} /></div>
      <small>{row.detail}</small>
    </li>)}</ol>
    <p className="b-energy__note">این مقایسه فقط انرژی را نشان می‌دهد؛ ترکیب مواد مغذی غذاها متفاوت است. مقدار برنج و تخم‌مرغ تقریبی است.</p>
    <details className="b-energy__sources"><summary>مبنای عددها</summary><p>ات‌مت: جدول روی قوطی، در هر ۶۰ گرم. غذاهای مرجع: USDA، پایگاه SR28؛ برنج سفید پخته ۱۳۰ و تخم‌مرغ آب‌پز ۱۵۵ کیلوکالری در ۱۰۰ گرم.</p><a href="https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg20.pdf#page=337" target="_blank" rel="noopener noreferrer">مرجع برنج · USDA</a><a href="https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR/SR28/reports/sr28fg01.pdf#page=384" target="_blank" rel="noopener noreferrer">مرجع تخم‌مرغ · USDA</a></details>
  </div>;
}
