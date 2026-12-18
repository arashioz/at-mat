'use client';
import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import type { KitchenRecipe, KitchenRecipeView } from './types';
import { KitchenIcon } from './kitchen-icons';

type Progress = Record<KitchenRecipeView, number[]>;
const emptyProgress: Progress = { ingredients: [], steps: [] };
const indices = (value: unknown) => Array.isArray(value) ? value.filter((index): index is number => Number.isInteger(index) && index >= 0) : [];

export function PersonalRecipe({ recipe, progressKey, initialView = 'ingredients', showRecipePhoto = false, onSave, saved = false, saving = false }: {
  recipe: KitchenRecipe;
  progressKey: string;
  initialView?: KitchenRecipeView | null;
  showRecipePhoto?: boolean;
  onSave?: () => void;
  saved?: boolean;
  saving?: boolean;
}) {
  const [view, setView] = useState(initialView);
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const id = useId();
  const storageKey = `atmat-recipe-checks:${progressKey}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Partial<Progress> | null;
      setProgress({ ingredients: indices(saved?.ingredients), steps: indices(saved?.steps) });
    } catch { setProgress(emptyProgress); }
  }, [storageKey]);

  function check(section: KitchenRecipeView, index: number, checked: boolean) {
    const updated = { ...progress, [section]: checked ? [...progress[section], index] : progress[section].filter(item => item !== index) };
    setProgress(updated);
    try { localStorage.setItem(storageKey, JSON.stringify(updated)); } catch { /* The checklist still works in this view. */ }
  }

  const saveLabel = saved ? 'در آشپزخانهٔ من ذخیره شد' : saving ? 'در حال ذخیره' : 'ذخیره در آشپزخانهٔ من';
  return (
    <article className="k-recipe" aria-labelledby={`${id}-title`}>
      <header className="k-recipe__head">
        {showRecipePhoto && recipe.image && <img className="k-recipe__photo" src={recipe.image} alt="" width={48} height={48} loading="lazy" />}
        <div className="k-recipe__summary">
          <h3 id={`${id}-title`}>{recipe.sourceSlug ? <Link href={`/recipes/${recipe.sourceSlug}`} title="دیدن دستور اصلی">{recipe.title}</Link> : recipe.title}</h3>
          <p>{recipe.servings.toLocaleString('fa-IR')} نفر{recipe.duration && <> <span aria-hidden="true">·</span> {recipe.duration}</>}</p>
        </div>
        {onSave && <button className="k-icon-button k-recipe__save" type="button" onClick={onSave} disabled={saved || saving}
          aria-label={saveLabel} title={saveLabel}><KitchenIcon name={saved ? 'check' : 'bookmark'} /></button>}
      </header>
      <div className="k-recipe__views" role="group" aria-label="بخش‌های رسپی">
        <button type="button" aria-expanded={view === 'ingredients'} aria-controls={`${id}-ingredients`}
          onClick={() => setView(view === 'ingredients' ? null : 'ingredients')}>لیست خرید <KitchenIcon name="chevron" /></button>
        <button type="button" aria-expanded={view === 'steps'} aria-controls={`${id}-steps`}
          onClick={() => setView(view === 'steps' ? null : 'steps')}>قدم‌های پخت <KitchenIcon name="chevron" /></button>
      </div>
      <div id={`${id}-ingredients`} hidden={view !== 'ingredients'}>
        <ul className="k-checklist">{recipe.ingredients.map((ingredient, index) => <li key={index}><label>
          <input type="checkbox" checked={progress.ingredients.includes(index)} onChange={event => check('ingredients', index, event.target.checked)} /><span>{ingredient}</span>
        </label></li>)}</ul>
      </div>
      <div id={`${id}-steps`} hidden={view !== 'steps'}>
        {recipe.preparation && <p className="k-recipe__prep">{recipe.preparation}</p>}
        <ol className="k-steps">{recipe.steps.map((step, index) => <li key={index}><label>
          <input type="checkbox" aria-label={`${step.title} انجام شد`} checked={progress.steps.includes(index)} onChange={event => check('steps', index, event.target.checked)} />
          <span><strong>{(index + 1).toLocaleString('fa-IR')}. {step.title}</strong><span>{step.text}</span></span>
        </label></li>)}</ol>
        {recipe.tip && <p className="k-tip">{recipe.tip}</p>}
      </div>
    </article>
  );
}
