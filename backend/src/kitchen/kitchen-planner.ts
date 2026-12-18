import type { PublishedRecipe, RecipeFields } from '../recipes/recipe.types';
import { toAsciiDigits } from '../common/utils/phone.util';
import type { KitchenMessage, KitchenRecipe, KitchenRecipeView, KitchenReply } from './kitchen.types';

type CatalogReply = KitchenReply & { catalogOnly?: true };

export const normalize = (text: string) => toAsciiDigits(text).replace(/ي/g, 'ی').replace(/ك/g, 'ک')
  .replace(/٫/g, '.').replace(/[\u200c\u064b-\u065f]/g, ' ').replace(/\s+/g, ' ').toLowerCase().trim();
export const containsTuna = (text: string) => /(?:^|[^\p{L}\p{N}])(?:تن|تون|tuna)(?=$|[^\p{L}\p{N}])/u.test(normalize(text));
const numberWords: Record<string, number> = {
  صفر: 0, یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, هفت: 7, هشت: 8,
  نه: 9, ده: 10, یازده: 11, دوازده: 12, سیزده: 13, چهارده: 14, پانزده: 15,
  شانزده: 16, هفده: 17, هجده: 18, نوزده: 19, بیست: 20,
  سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هفتاد: 70, هشتاد: 80, نود: 90,
  صد: 100, یکصد: 100, دویست: 200, سیصد: 300, چهارصد: 400, پانصد: 500,
  ششصد: 600, هفتصد: 700, هشتصد: 800, نهصد: 900, هزار: 1000,
};
const numberJoin = /\s+و\s*|\s*و\s+/u;
const numberWord = '(?:' + Object.keys(numberWords).join('|') + ')';
const spokenNumber = '(?:منفی\\s+)?' + numberWord + '(?:(?:' + numberJoin.source + ')' + numberWord + ')*';
const quantity = '(?:[+−-]?\\d+(?:[.,]\\d+)?|' + spokenNumber + ')';
const servingsPattern = new RegExp(
  `(?:^|[^\\p{L}\\p{N}.,+−-])(${quantity})\\s*نفر(?:ه)?(?=$|[^\\p{L}\\p{N}])`,
  'gu',
);
const timePattern = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])(?:(زیر|کمتر از|حد\\s*اکثر|نهایتا|تا|در)\\s+(${quantity})\\s*(دقیقه|ساعت)|(${quantity})\\s*(دقیقه|ساعت)\\s+وقت\\s+دار(?:م|یم))(?=$|[^\\p{L}\\p{N}])`,
  'gu',
);
const durationPattern = /^(?:حدود\s+)?(\d+(?:[.,]\d+)?)\s*(?:(?:تا|[-–—])\s*(\d+(?:[.,]\d+)?)\s*)?(دقیقه|ساعت)$/u;

function parseNumber(value: string) {
  if (/^[+−-]?\d/u.test(value)) return Number(value.replace('−', '-').replace(',', '.'));
  const negative = value.startsWith('منفی ');
  const words = (negative ? value.slice('منفی '.length) : value).split(numberJoin);
  const amount = words.reduce((sum, word) => sum + numberWords[word], 0);
  return negative ? -amount : amount;
}

function requestedTime(text: string) {
  const last = [...text.matchAll(timePattern)].at(-1);
  if (!last) return;
  const [, operator, limit, limitUnit, available, availableUnit] = last;
  const amount = parseNumber(limit ?? available);
  if (!Number.isFinite(amount) || amount < 0) return;
  return { minutes: (limitUnit ?? availableUnit) === 'ساعت' ? amount * 60 : amount, strict: operator === 'زیر' || operator === 'کمتر از' };
}

function durationInMinutes(duration: string) {
  const match = normalize(duration).match(durationPattern);
  if (!match) return;
  const [, start, end, unit] = match;
  const upper = Math.max(parseNumber(start), parseNumber(end ?? start));
  return unit === 'ساعت' ? upper * 60 : upper;
}

const fa = (n: number) => n.toLocaleString('fa-IR', { maximumFractionDigits: 2 });
const groups = [
  ['ماهی', 'تن ماهی', 'غذای دریایی', 'دریایی'],
  ['لبنیات', 'شیر', 'پنیر', 'ماست', 'خامه', 'کره'],
  ['تخم مرغ', 'مایونز'],
  ['گلوتن', 'گندم', 'نان', 'پاستا', 'ماکارونی', 'کوسکوس', 'آرد', 'نودل'],
  ['سویا', 'سس سویا'], ['کنجد', 'ارده'], ['بادام', 'گردو', 'پسته', 'فندق', 'بادام زمینی'],
];
const common = ['سیب زمینی', 'قارچ', 'پیاز', 'سیر', 'ذرت', 'خیار', 'گوجه', 'شوید', 'فلفل', 'خردل', 'اسفناج'];
const ingredientTerms = new Map(common.map(ingredient => [ingredient, new RegExp(`(?:^|[^\\p{L}\\p{N}])${ingredient}(?=$|[^\\p{L}\\p{N}])`, 'u')]));
const restriction = /(?:^|(?<=[^\p{L}\p{N}]))(?:بدون|حساسیت به|آلرژی به)\s+([^،,؛;.!؟?]+?)(?=$|[،,؛;.!؟?]|\s+(?:(?:و\s+)?بدون|با|برای|حساسیت به|آلرژی به)\s)/gu;
const oven = /(?:^|[^\p{L}\p{N}])فر(?=$|[^\p{L}\p{N}])|تنوری/u;
const flavorTerms: Record<Exclude<RecipeFields['flavor'], ''>, RegExp> = {
  brine: /آب\s*نمک/,
  'olive-oil': /روغن زیتون|تن (?:ماهی )?زیتون/,
  sunflower: /آفتاب\s*گردان/,
  pepper: /فلفلی/,
  smoked: /دودی/,
  dill: /شویدی/,
};
const dishTerms = [
  /سالاد/, /ساندویچ|(?:^|\s)رپ(?=$|[^\p{L}\p{N}])/u, /پاستا|ماکارونی|اسپاگتی/, /نودل/,
  /سوپ/, /کوکو/, /املت/, /پیتزا/, /(?:^|\s)پای(?=$|[^\p{L}\p{N}])/u, /خوراک/,
];

function requestedRecipe(input: string) {
  // An ingredient mentioned only as an exclusion should not select a dish or flavor.
  const wanted = input.replace(restriction, ' ');
  const flavor = Object.entries(flavorTerms).find(([, term]) => term.test(wanted))?.[0];
  const dish = dishTerms.find(term => term.test(wanted));
  const additions = [...wanted.matchAll(/(?:^|(?<=[^\p{L}\p{N}]))با\s+([^،,؛;.!؟?]+?)(?=$|[،,؛;.!؟?]|\s+(?:با|برای)\s)/gu)].map(match => match[1]);
  const requiredIngredients = [...ingredientTerms].filter(([, term]) => additions.some(addition => term.test(addition))).map(([ingredient]) => ingredient);
  return { flavor, dish, requiredIngredients };
}

export function preferences(messages: KitchenMessage[], prompt: string) {
  const input = normalize(prompt);
  const history = normalize([...messages.filter(m => m.role === 'user').map(m => m.text), prompt].join('؛ '));
  const amounts = [...history.matchAll(servingsPattern)];
  const amount = amounts.at(-1)?.[1];
  const requestedServings = amount ? parseNumber(amount) : 2;
  const invalidServings = !Number.isInteger(requestedServings) || requestedServings < 1 || requestedServings > 12;
  const servings = invalidServings ? 2 : requestedServings;
  const excluded = new Set<string>();
  const restrictions = [...history.matchAll(restriction)].map(match => match[1]);
  for (const ingredient of [...groups.flat(), ...common]) {
    if (restrictions.some(s => s.includes(ingredient)) || history.includes(`${ingredient} ندارم`) || history.includes(`به ${ingredient} حساسیت`)) {
      const group = groups.find(g => g[0] === ingredient || (history.includes('حساسیت') || history.includes('آلرژی')) && g.includes(ingredient));
      for (const term of group ?? [ingredient]) excluded.add(term);
    }
  }
  const quick = /سریع|فوری|وقت کم/.test(history);
  const vegetarian = /گیاه خوار|وگان|بدون ماهی|بدون تن/.test(history);
  const noOven = /بدون فر|فر ندارم/.test(history);
  return { servings, invalidServings, excluded: [...excluded], quick, vegetarian, noOven, history, timeLimit: requestedTime(history), ...requestedRecipe(input) };
}

export function recipeAllowed(recipe: PublishedRecipe, excluded: string[]) {
  const text = normalize(recipe.ingredients.join(' '));
  return !excluded.some(term => text.includes(term));
}

export function hasRequiredIngredients(ingredients: string[], required: string[]) {
  const text = normalize(ingredients.join(' '));
  return required.every(ingredient => ingredientTerms.get(ingredient)?.test(text));
}

export function catalogCandidates(catalog: PublishedRecipe[], prefs: ReturnType<typeof preferences>) {
  return catalog.filter(recipe => {
    if (prefs.flavor && recipe.flavor !== prefs.flavor) return false;
    if (prefs.dish && !prefs.dish.test(normalize(`${recipe.category} ${recipe.title}`))) return false;
    if (!recipeAllowed(recipe, prefs.excluded)) return false;
    if (!hasRequiredIngredients(recipe.ingredients, prefs.requiredIngredients)) return false;
    if (prefs.timeLimit) {
      const duration = durationInMinutes(recipe.duration);
      const { minutes, strict } = prefs.timeLimit;
      if (!duration || (strict ? duration >= minutes : duration > minutes)) return false;
    }
    return !prefs.noOven || (!oven.test(normalize(recipe.category)) && !usesOven(recipe.steps));
  });
}

export function usesOven(steps: { title: string; text: string }[]) {
  return oven.test(normalize(steps.map(step => `${step.title} ${step.text}`).join(' ')));
}

export function scaleRecipe(source: PublishedRecipe, servings: number): KitchenRecipe {
  const amount = normalize(source.servings).match(/(\d+)\s*(?:نفر|وعده|ساندویچ|رپ)/)?.[1];
  const factor = servings / (Number(amount) || 2);
  const ingredients = source.ingredients.map(line => {
    if (factor === 1) return line;
    let result = line.replace(/^([۰-۹\d]+(?:[٫.][۰-۹\d]+)?)(?:\s+تا\s+([۰-۹\d]+(?:[٫.][۰-۹\d]+)?))?/, (_match, first: string, last?: string) =>
      `${fa(Number(normalize(first)) * factor)}${last ? ` تا ${fa(Number(normalize(last)) * factor)}` : ''}`);
    const fractions: Record<string, number> = { 'یک‌چهارم': .25, 'یک‌سوم': 1 / 3, 'نیم': .5 };
    result = result.replace(/^(یک‌چهارم|یک‌سوم|نیم)/, value => fa(fractions[value] * factor));
    if (/قوطی/.test(result)) result = result.replace(/،\s*((?:[۰-۹\d]|حدود).*)/, '، هر قوطی: $1');
    return result;
  });
  const image = source.photos['cover-a'];
  return {
    title: source.title, sourceSlug: source.slug, sourceTitle: source.title, flavor: source.flavor,
    image: image ? `/media/${image.key}` : null, servings, duration: source.duration, ingredients,
    preparation: source.preparation, steps: source.steps, tip: source.tip,
  };
}

function recipeChatNote(source: PublishedRecipe, { excluded, noOven }: ReturnType<typeof preferences>) {
  const tip = source.tip.trim();
  const firstSentence = (copy: string) => copy.split(/(?<=[.!؟])\s/, 1)[0];
  const note = [tip, firstSentence(tip), firstSentence(source.intro.trim())].find(copy => {
    if (!copy || copy.length > 160) return false;
    const text = normalize(copy);
    return !excluded.some(term => text.includes(term)) && !(noOven && oven.test(text));
  });
  return note?.replaceAll(' را ', ' رو ')
    .replaceAll('می‌توانید', 'می‌تونی')
    .replaceAll('نگه دارید', 'نگه دار')
    .replace(/(?<![\p{L}\u200c])(ن?کن|بچش|بگذار|برگردان|بچین|ن?بده|بگیر|بزن|ببر|بپز|بردار|نجوشان)ید(?![\p{L}\u200c])/gu, '$1');
}

export const storageReply: CatalogReply = {
  mode: 'catalog', recipe: null, catalogOnly: true,
  text: 'غذای پخته را در ظرف کم‌عمق و دربسته، حداکثر تا ۲ ساعت پس از آماده‌سازی داخل یخچال با دمای ۴ درجه یا کمتر بگذار؛ در هوای بالای ۳۲ درجه این زمان ۱ ساعت است. اگر درست سرد و نگهداری شده باشد، معمولاً تا ۳ تا ۴ روز قابل نگهداری است. دستور روی بسته و مواد زودفسادتر را هم در نظر بگیر.\nاگر مدت یا دمای نگهداری نامشخص است، از ظاهر یا بو نتیجه نگیر که غذا سالم است. دربارهٔ غذای مشخصت بگو: چند ساعت مانده و داخل یخچال بوده؟',
  links: [
    { title: 'راهنمای نگهداری غذا · FDA', href: 'https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely' },
    { title: 'مدت نگهداری غذای پخته · USDA', href: 'https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely/' },
  ], suggestions: ['لیست خرید این رسپی را بده', 'یک رسپی سریع پیشنهاد بده'],
};

export function requestedRecipeView(input: string): KitchenRecipeView | undefined {
  if (/خرید|بخر|مواد لازم/.test(input)) return 'ingredients';
  if (/مرحله|قدم|روش پخت|طرز پخت/.test(input)) return 'steps';
}

export function planFromCatalog(catalog: PublishedRecipe[], messages: KitchenMessage[], prompt: string): CatalogReply {
  const input = normalize(prompt);
  const prefs = preferences(messages, prompt);
  const previous = [...messages].reverse().find(m => m.reply?.recipe)?.reply?.recipe;
  if (prefs.invalidServings) return { mode: 'catalog', recipe: null, catalogOnly: true, text: 'می‌تونم مقدار مواد رو برای ۱ تا ۱۲ نفر تنظیم کنم. برای چند نفر درست کنیم؟', links: [], suggestions: ['برای ۲ نفر', 'برای ۴ نفر'] };
  if (/باردار|شیرده|جیوه|بیماری|دیابت|فشار خون|کلیه|نوزاد|مسموم|درمان/.test(input)) return {
    mode: 'catalog', recipe: null, catalogOnly: true, text: 'می‌توانم در انتخاب مواد و روش پخت همراهت باشم، اما مقدار مجاز مصرف یا رژیم مناسب این شرایط را باید با پزشک یا متخصص تغذیه بررسی کنی. اگر محدودیت غذایی مشخصی به تو داده‌اند، همان را بگو تا رسپی‌های مرتبط را پیدا کنیم.', links: [], suggestions: ['رسپی‌های موجود را پیشنهاد بده'],
  };
  if (/نگهداری|نگه داری|یخچال|فریزر|فاسد|خراب|بیرون مانده|بیرون مونده|باد کرده|قوطی باد|قوطی متورم|قوطی زنگ/.test(input)) {
    if (/باد کرده|بادکرده|متورم|نشتی|زنگ/.test(input)) return { ...storageReply, text: 'قوطی متورم، نشتی‌دار یا به‌شدت آسیب‌دیده را مصرف نکن و برای امتحان سالم‌بودنش نچش. جوشاندن، راه مطمئنی برای سالم‌کردن قوطی آسیب‌دیده نیست. برای جایگزین، بستهٔ سالم و تاریخ‌دار انتخاب کن.' };
    return storageReply;
  }
  if (prefs.vegetarian || prefs.excluded.some(x => ['ماهی', 'تن ماهی', 'دریایی'].includes(x))) return {
    mode: 'catalog', recipe: null, catalogOnly: /حساسیت|آلرژی/.test(prefs.history) || undefined, text: 'رسپی‌های فعلی ات‌مت همگی تن ماهی دارند و با این محدودیت سازگار نیستند. برای حساسیت به ماهی یا غذای گیاهی، از این مجموعه دستور پیشنهاد نمی‌کنم. اگر منظورت محدودیت دیگری است، دقیق‌تر بنویس.', links: [], suggestions: [],
  };
  if (/حساسیت|آلرژی/.test(prefs.history)) return {
    mode: 'catalog', recipe: null, catalogOnly: true, text: 'برای حساسیت غذایی، اطلاعات فعلی رسپی‌ها برای تأیید ایمنی کافی نیست. ترکیبات و هشدار تماس با مواد حساسیت‌زا روی همهٔ بسته‌ها را بررسی کن و از راهنمایی متخصصت استفاده کن. این نسخه نمی‌تواند یک رسپی را بدون آلرژن تضمین کند.', links: [], suggestions: [],
  };
  if (/آدرس\s*(?:دفتر|شرکت)|شماره\s*(?:تماس|تلفن)/.test(input)) return {
    mode: 'catalog', recipe: null, catalogOnly: true, text: 'شماره و راه‌های تماس با تیم ات‌مت رو توی صفحهٔ دربارهٔ ما ببین.',
    links: [{ title: 'دربارهٔ ما و راه‌های تماس', href: '/about' }], suggestions: [],
  };
  if (/عکس|تصویر/.test(input) && (prefs.flavor || /قوطی|بسته بندی|محصول/.test(input)) && !prefs.dish) {
    const flavor = prefs.flavor || previous?.flavor;
    if (!flavor) return {
      mode: 'catalog', recipe: null, catalogOnly: true, text: 'عکس قوطی کدوم طعم رو می‌خوای ببینی؟', links: [],
      suggestions: ['عکس قوطی آب‌نمک', 'عکس قوطی دودی'],
    };
    return {
      mode: 'catalog', recipe: null, catalogOnly: true, productFlavor: flavor, text: 'این عکسِ درِ قوطیه. توی صفحهٔ محصول می‌تونی ترکیبات و پیشنهادهای سرو همون طعم رو ببینی.',
      links: [{ title: 'مشاهدهٔ محصول', href: `/flavors/${flavor}` }], suggestions: [],
    };
  }
  const hasTimeRequest = !!requestedTime(input);
  const cookingRequest = prefs.flavor || prefs.dish || hasTimeRequest || /غذا|رسپی|دستور|آشپزی|بپز|پخت|ناهار|شام|خرید|بخر|نفر|مواد لازم|مرحله|قدم/.test(input)
    || common.some(ingredient => input.includes(ingredient)) || /(?:^|\s)تن(?=$|[^\p{L}\p{N}])/u.test(input);
  const followUp = (hasTimeRequest || /این|همین|همون|خرید|مرحله|بپز|پخت|نفر|جایگزین|بدون/.test(input)) && !/دیگر|دیگه|جدید/.test(input);
  if (!cookingRequest && !(previous && followUp)) return {
    mode: 'catalog', recipe: null,
    text: 'برای انتخاب غذا، مقدار مواد و مراحل پخت می‌تونم کمکت کنم. بگو چه موادی داری یا هوس چه غذایی کردی.',
    links: [], suggestions: ['با تن و سیب‌زمینی برای دو نفر چی بپزم؟', 'یک سالاد سریع پیشنهاد بده'],
  };
  const safe = catalogCandidates(catalog, prefs);
  const words = [...new Set((input.match(/\p{L}{3,}/gu) ?? []).filter(word =>
    !['برای', 'دارم', 'رسپی', 'بده', 'است', 'بدون', 'خواهم', 'میخوام'].includes(word)))];
  const ranked = safe.map(recipe => {
    const title = normalize(`${recipe.title} ${recipe.category} ${recipe.flavorLabel}`);
    const ingredients = normalize(recipe.ingredients.join(' '));
    const duration = durationInMinutes(recipe.duration) ?? 0;
    const score = words.reduce((n, word) => n + (title.includes(word) ? 3 : ingredients.includes(word) ? 1 : 0), 0)
      + (prefs.quick && duration > 0 && duration <= 20 ? 5 : 0);
    return { recipe, score };
  }).sort((a, b) => b.score - a.score);
  const source = followUp && previous ? safe.find(r => r.slug === previous.sourceSlug) ?? ranked[0]?.recipe
    : /دیگر|دیگه|جدید/.test(input) ? ranked.find(r => r.recipe.slug !== previous?.sourceSlug)?.recipe : ranked[0]?.recipe;
  const timeNote = 'زمان رسپی از وقتی حساب می‌شه که تن آماده‌ست. زمان جوشاندن قوطی جداست.';
  if (!source) {
    const text = prefs.timeLimit
      ? `بین رسپی‌هایی که با شرایطت جور درمیاد، گزینه‌ای با زمان ${prefs.timeLimit.strict ? 'کمتر از' : 'حداکثر'} ${fa(prefs.timeLimit.minutes)} دقیقه پیدا نکردم. ${timeNote}`
      : 'بین رسپی‌های ات‌مت، چیزی پیدا نکردم که با همهٔ شرط‌هات جور دربیاد. بگو چه موادی دم دستته و چقدر وقت داری تا دوباره بگردم.';
    return { mode: 'catalog', recipe: null, text, links: [], suggestions: [] };
  }
  const recipe = scaleRecipe(source, prefs.servings);
  const links = [
    { title: `دستور اصلی: ${source.title}`, href: `/recipes/${source.slug}` },
    { title: `آشنایی با تن ${source.flavorLabel}`, href: `/flavors/${source.flavor}` },
  ];
  const suggestions = [recipe.servings === 4 ? 'برای ۲ نفر تنظیمش کن' : 'برای ۴ نفر تنظیمش کن', 'یه رسپی دیگه پیشنهاد بده'];
  const timing = prefs.timeLimit ? ' ' + timeNote : '';
  const recipeView = requestedRecipeView(input);
  if (recipeView === 'ingredients') return {
    mode: 'catalog', recipe, links, suggestions, recipeView: 'ingredients',
    text: `لیست خرید رو برای ${fa(recipe.servings)} نفر آماده کردم. هر چی توی خونه داری تیک بزن تا ببینی چی مونده که بخری.${timing}`,
  };
  if (recipeView === 'steps') return {
    mode: 'catalog', recipe, links, suggestions, recipeView: 'steps',
    text: `اول قوطی رو طبق دستور آماده کن. قدم‌های پخت بازه و می‌تونی هر مرحله رو که انجام دادی تیک بزنی.${timing}`,
  };
  const resizing = previous?.sourceSlug === source.slug && previous.servings !== recipe.servings;
  const opening = resizing
    ? `همون «${recipe.title}» رو برای ${fa(recipe.servings)} نفر تنظیم کردم.`
    : `«${recipe.title}» رو امتحان کن.`;
  const note = recipeChatNote(source, prefs);
  return {
    mode: 'catalog', recipe, links, suggestions,
    text: `${opening}${note ? '\n' + note : ''}${timing}`,
  };
}
