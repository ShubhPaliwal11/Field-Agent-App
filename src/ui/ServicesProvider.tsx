import type { ReactNode } from 'react';

import type { AppServices } from '../core/services/appServices';
import { ServicesContext } from '../core/services/servicesContext';

export function ServicesProvider({ services, children }: { services: AppServices; children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}
