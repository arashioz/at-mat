// Public product lines, identified by the same stable slugs as /flavors/:flavor.
// A listing here records availability at a location; it does not change ERP stock.
export const SALES_PRODUCTS = [
  { slug: 'brine', label: 'تن ماهی در آب‌نمک' },
  { slug: 'olive-oil', label: 'تن ماهی در روغن زیتون' },
  { slug: 'sunflower', label: 'تن ماهی در روغن آفتابگردان' },
  { slug: 'pepper', label: 'تن ماهی فلفلی' },
  { slug: 'smoked', label: 'تن ماهی دودی' },
  { slug: 'dill', label: 'تن ماهی شویدی' },
] as const;

export const SALES_PRODUCT_SLUGS = SALES_PRODUCTS.map(product => product.slug);
