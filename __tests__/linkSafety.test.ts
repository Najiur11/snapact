import { checkLink } from '@/features/actions/linkSafety';

describe('checkLink', () => {
  it('accepts a normal https link with no warnings', () => {
    const r = checkLink('https://example.com/page');
    expect(r.ok).toBe(true);
    expect(r.host).toBe('example.com');
    expect(r.warnings).toHaveLength(0);
  });
  it('adds https:// to a bare domain', () => {
    expect(checkLink('example.com').url).toBe('https://example.com/');
  });
  it('blocks non-web schemes', () => {
    expect(checkLink('javascript:alert(1)').ok).toBe(false);
    expect(checkLink('intent://scan/#Intent;end').ok).toBe(false);
  });
  it('warns about http, IP hosts, look-alike and hidden-user links', () => {
    expect(checkLink('http://example.com').warnings.join()).toMatch(/not encrypted/);
    expect(checkLink('https://192.168.1.10/login').warnings.join()).toMatch(/IP address/);
    expect(checkLink('https://xn--pple-43d.com').warnings.join()).toMatch(/look-alike/);
    expect(checkLink('https://bank.com@evil.com').warnings.join()).toMatch(/@/);
    expect(checkLink('https://bit.ly/abc').warnings.join()).toMatch(/shortened/);
  });
});
