import { describe, expect, it } from 'vitest';
import {
  getCustomerSafeSourceUrl,
  getCustomerSourceLanguage,
  getCustomerSourceSite,
  normalizeSourceSite,
} from '@/domain/customerSource';

describe('customerSource', () => {
  it('normalizes hostnames from sourceSite or sourceUrl', () => {
    expect(normalizeSourceSite('https://www.KadnarGroup.com/tr/iletisim')).toBe('kadnargroup.com');
    expect(normalizeSourceSite('', 'https://www.example.com:8443/quote?a=1')).toBe('example.com');
    expect(normalizeSourceSite('kadnargroup.com', 'https://other.example.com/form')).toBe(
      'kadnargroup.com',
    );
    expect(normalizeSourceSite('javascript:alert(1)', '')).toBe('');
  });

  it('resolves display site and falls back for legacy website_form leads', () => {
    expect(
      getCustomerSourceSite({
        sourceSite: '',
        sourceUrl: 'https://kadnargroup.com/de/modular-container-solutions/',
        createdBy: 'website_form',
      }),
    ).toBe('kadnargroup.com');

    expect(
      getCustomerSourceSite({
        sourceSite: '',
        sourceUrl: '',
        createdBy: 'website_form',
      }),
    ).toBe('Web Formu');

    expect(
      getCustomerSourceSite({
        sourceSite: '',
        sourceUrl: '',
        createdBy: 'user_1',
      }),
    ).toBe('');
  });

  it('only allows http/https URLs and valid language codes', () => {
    expect(getCustomerSafeSourceUrl({ sourceUrl: 'https://kadnargroup.com/en/contact/' })).toBe(
      'https://kadnargroup.com/en/contact/',
    );
    expect(getCustomerSafeSourceUrl({ sourceUrl: 'javascript:alert(1)' })).toBe('');
    expect(getCustomerSourceLanguage({ sourceLanguage: 'de' })).toBe('DE');
    expect(getCustomerSourceLanguage({ sourceLanguage: 'tr_TR' })).toBe('TR-TR');
    expect(getCustomerSourceLanguage({ sourceLanguage: '<script>' })).toBe('');
  });
});
