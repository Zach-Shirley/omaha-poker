/**
 * THE ONE PLACE a variant plugs in. Everything else reads the active variant from here.
 * See VARIANT_GUIDE.md.
 */
import { omaha } from './omaha';
import type { Variant } from './types';

export const VARIANT: Variant = omaha;

export type { Variant } from './types';
