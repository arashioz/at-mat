import type { Ingredient } from '../products/types';
import './ingredient-tabs.css';

export function IngredientTabs({ steps }: { steps: readonly Ingredient[] }) {
  return <ul className="b-ingredients" aria-label="ترکیبات قوطی" dir="rtl">
    {steps.map(step => <li key={step.id}>{step.title}</li>)}
  </ul>;
}
