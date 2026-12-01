export const APP_NAME = 'PageAudit Local';
export const APP_VERSION = '1.1.0';

export const GUMROAD_VERIFY_ENDPOINT = 'https://api.gumroad.com/v2/licenses/verify';

export const GUMROAD_PRODUCT_ID: string =
  import.meta.env.VITE_GUMROAD_PRODUCT_ID || 'aJjeHoq4j792PuVYGElwjA==';

/**
 * Dynamically reads VITE_GUMROAD_PRODUCT_ID so runtime test stubs (`vi.stubEnv`)
 * and environment overrides are respected without reloading modules.
 */
export function getGumroadProductId(): string {
  return import.meta.env.VITE_GUMROAD_PRODUCT_ID || 'aJjeHoq4j792PuVYGElwjA==';
}

export const GUMROAD_CHECKOUT_URL: string =
  import.meta.env.VITE_GUMROAD_CHECKOUT_URL ||
  'https://truongster65.gumroad.com/l/pageaudit-pro/AUDIT15';

export const PRO_PRICE_LABEL = '$24';
export const EARLY_BIRD_PRICE_LABEL = '$15';
export const EARLY_BIRD_CODE = 'AUDIT15';
