export type SalesProduct = { slug: string; label: string };
export type SalesOutletFields = {
  name: string; kind: 'store' | 'distributor'; city: string; address: string; phone: string;
  description: string; latitude: number; longitude: number; productSlugs: string[];
  isActive: boolean; isSample: boolean;
};
export type SalesOutlet = SalesOutletFields & { _id: string; createdAt: string; updatedAt: string };
export const OUTLET_KIND = { store: 'فروشگاه', distributor: 'مرکز پخش' } as const;
