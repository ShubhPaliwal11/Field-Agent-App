import { createContext } from 'react';

import type { AppServices } from './appServices';

/** Provided by ui/ServicesProvider.tsx; read through the hooks in core/hooks. */
export const ServicesContext = createContext<AppServices | null>(null);
