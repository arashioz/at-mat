import { BrandEdge } from './brand-edge';
import type { ProductNutrition } from '../products/types';
import { EnergyComparison } from './energy-comparison';
import './brine-nutrition.css';

export function BrineNutrition({ nutrition }: { nutrition: ProductNutrition }) {
  return (
    <section className="b-nutrition" id="nutrition" aria-labelledby="nutrition-title">
      <BrandEdge id="nutrition-logo-start" className="b-nutrition__wave" animated />
      <BrandEdge id="nutrition-logo-end" className="b-nutrition__wave b-nutrition__wave--end" animated />
      <div className="b-nutrition__layout">
        <header className="b-nutrition__head">
          <p className="b-kicker" data-reveal><b>۰۲</b>ارزش غذایی</p>
          <h2 id="nutrition-title">
            <span className="b-mask"><span data-line>یک وعده،</span></span>
            <span className="b-mask"><span data-line>کنار انتخاب‌های دیگر.</span></span>
          </h2>
          <p className="b-nutrition__intro" data-reveal>کالری یک وعده از این طعم را کنار دو غذای آشنا ببین.</p>
        </header>
        <div className="b-nutrition__comparison">
          <EnergyComparison energy={nutrition.rows.find(row => row.name === 'انرژی')!.value} serving={nutrition.serving} />
          <details className="b-nutrition__label"><summary>جزئیات ارزش غذایی روی قوطی</summary>
        <figure className="b-facts">
          <figcaption id="nutrition-table-title">
            <span>اطلاعات برچسب</span>
            <small>{nutrition.serving}</small>
          </figcaption>
          <table aria-labelledby="nutrition-title nutrition-table-title">
            <tbody>
              {nutrition.rows.map((row) => (
                <tr key={row.name} data-level={row.level ?? undefined}>
                  <th scope="row">{row.level ? <i aria-hidden="true" /> : null}{row.name}</th>
                  <td><b>{row.value}</b><span>{row.unit}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="b-legend" aria-label="راهنمای رنگ">
            {nutrition.legend.map((item) => (
              <li key={item.level} data-level={item.level}><i aria-hidden="true" />{item.label}</li>
            ))}
          </ul>
        </figure>
          </details>
        </div>
      </div>
    </section>
  );
}
