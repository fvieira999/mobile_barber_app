export type ServiceType = 'hair' | 'beard' | 'hair_beard';

export const SERVICE_TYPES: readonly ServiceType[] = ['hair', 'beard', 'hair_beard'];

export const SERVICE_LABELS: Record<ServiceType, string> = {
  hair: 'Cabelo',
  beard: 'Barba',
  hair_beard: 'Cabelo + Barba',
};

/** createdAt = epoch ms */
export interface Sale {
  id: number;
  service: ServiceType;
  amountCents: number;
  createdAt: number;
}

export type NewSale = Omit<Sale, 'id'>;

export type ServiceFilter = ServiceType | 'all';
