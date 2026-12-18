import { BrandEdge } from './brand-edge';
import type { ProductNutrition } from '../products/types';
import { EnergyComparison } from './energy-comparison';
import './brine-nutrition.css';

export function BrineNutrition({ nutrition }: { nutrition: ProductNutrition }) {
  return (
    <section className="b-nutrition" id="nutrition" aria-labelledby="nutrition-title">
      <BrandEdge id="nutrition-logo-start" className="b-nutrition__wave" />
      <div className="b-nutrition__layout">
        <header className="b-nutrition__head">
          <p className="b-kicker" data-reveal><b>۰۳</b>ارزش غذایی</p>
          <h2 id="nutrition-title">
            <span className="b-mask"><span data-line>یک وعده،</span></span>
            <span className="b-mask"><span data-line>کنار انتخاب‌های دیگر.</span></span>
          </h2>
          <p className="b-nutrition__intro" data-reveal>کالری یک وعده از این طعم را کنار دو غذای آشنا ببین.</p>
        </header>
        <div className="b-nutrition__comparison">
          <EnergyComparison energy={nutrition.rows.find(row => row.name === 'انرژی')!.value} />
        </div>
      </div>
    </section>
  );
}
