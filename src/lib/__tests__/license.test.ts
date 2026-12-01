import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canAccessProAction,
  clearStoredLicense,
  loadStoredLicense,
  verifyGumroadLicenseKey,
} from '../license';

describe('PageAudit Local — Gumroad License Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects empty license keys without making network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await verifyGumroadLicenseKey('   ');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('empty_key');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects verification when VITE_GUMROAD_PRODUCT_ID is still the placeholder value', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'YOUR_GUMROAD_PRODUCT_ID');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const result = await verifyGumroadLicenseKey('ABCD-1234-EFGH-5678');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('unconfigured_product');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('activates and persists Pro license when Gumroad returns success=true and purchase is clean', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          purchase: {
            email: 'agency@example.com',
            refunded: false,
            chargebacked: false,
            disputed: false,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const result = await verifyGumroadLicenseKey('AAAA-BBBB-CCCC-DDDD');
    expect(result.ok).toBe(true);
    expect(result.license?.status).toBe('pro');
    expect(result.license?.email).toBe('agency@example.com');
    expect(result.license?.licenseKeyMasked).toBe('AAAA••••DDDD');

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.gumroad.com/v2/licenses/verify',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'product_id=prod_pageaudit_123&license_key=AAAA-BBBB-CCCC-DDDD&increment_uses_count=true',
      })
    );

    const loaded = loadStoredLicense();
    expect(loaded?.status).toBe('pro');
    expect(loaded?.email).toBe('agency@example.com');

    clearStoredLicense();
    expect(loadStoredLicense()).toBeNull();
  });

  it('strictly rejects refunded licenses', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          purchase: { email: 'refund@example.com', refunded: true },
        }),
        { status: 200 }
      )
    );

    const result = await verifyGumroadLicenseKey('REFUND-KEY-1234');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('refunded_or_disputed');
    expect(loadStoredLicense()).toBeNull();
  });

  it('strictly rejects chargebacked licenses', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          purchase: { email: 'cb@example.com', chargebacked: true },
        }),
        { status: 200 }
      )
    );

    const result = await verifyGumroadLicenseKey('CHARGEBACK-KEY-1234');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('refunded_or_disputed');
    expect(loadStoredLicense()).toBeNull();
  });

  it('strictly rejects disputed licenses', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          purchase: { email: 'dispute@example.com', disputed: true },
        }),
        { status: 200 }
      )
    );

    const result = await verifyGumroadLicenseKey('DISPUTED-KEY-1234');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('refunded_or_disputed');
    expect(loadStoredLicense()).toBeNull();
  });

  it('rejects unrecognized keys with HTTP 404 / success=false', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, message: 'That license does not exist.' }),
        { status: 404 }
      )
    );

    const result = await verifyGumroadLicenseKey('INVALID-KEY-0000');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('invalid_key');
  });

  it('handles offline/network failures gracefully', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await verifyGumroadLicenseKey('OFFLINE-KEY-1234');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('network_or_cors');
  });

  it('enforces Pro action gating accurately', () => {
    expect(canAccessProAction(false, false)).toBe(false);
    expect(canAccessProAction(true, false)).toBe(true);
    expect(canAccessProAction(false, true)).toBe(true);
  });

  it('strictly requires boolean success === true (rejects truthy string "true")', async () => {
    vi.stubEnv('VITE_GUMROAD_PRODUCT_ID', 'prod_pageaudit_123');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: 'true',
          purchase: { email: 'spoof@example.com' },
        }),
        { status: 200 }
      )
    );

    const result = await verifyGumroadLicenseKey('SPOOF-KEY-1234');
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe('invalid_key');
    expect(loadStoredLicense()).toBeNull();
  });
});
