export const recipesLink = { href: '/recipes', label: 'رسپی‌ها' } as const;
export const articlesLink = { href: '/articles', label: 'مقالات' } as const;
export const aboutLink = { href: '/about', label: 'دربارهٔ ما' } as const;
export const kitchenLink = { href: '/kitchen', label: 'همراه آشپزی ات‌مت' } as const;

export const siteLinks = [
  { href: '/', label: 'صفحهٔ اصلی' },
  { href: '/#products', label: 'محصولات' },
  recipesLink,
  articlesLink,
  aboutLink,
  { href: '/collaboration', label: 'فرم‌ها و ارتباط با ما' },
] as const;
