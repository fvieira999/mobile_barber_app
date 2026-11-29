import type { Sale, ServiceType } from '../../src/domain/types';

let nextId = 1;

export function sale(service: ServiceType, euros: number, at: Date): Sale {
  return { id: nextId++, service, amountCents: Math.round(euros * 100), createdAt: at.getTime() };
}
