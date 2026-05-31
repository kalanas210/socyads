import { describe, it, expect } from 'vitest';
import { maskContactInfo } from './contact-mask';

describe('maskContactInfo', () => {
  it('masks email addresses', () => {
    const r = maskContactInfo('reach me at jane.doe@example.com please');
    expect(r.hadContact).toBe(true);
    expect(r.masked).not.toContain('jane.doe@example.com');
    expect(r.masked).toContain('[contact hidden]');
  });

  it('masks phone numbers in several formats', () => {
    for (const phone of ['0771234567', '+94 77 123 4567', '(077) 123-4567']) {
      const r = maskContactInfo(`call ${phone} tonight`);
      expect(r.hadContact, phone).toBe(true);
      expect(r.masked, phone).toContain('[contact hidden]');
    }
  });

  it('masks URLs and handles', () => {
    const r = maskContactInfo('see youtube.com/@mychannel or dm @my_handle');
    expect(r.masked).toContain('[link hidden]');
    expect(r.masked).toContain('[handle hidden]');
    expect(r.hadContact).toBe(true);
  });

  it('does NOT over-mask ordinary numbers in normal chat', () => {
    const r = maskContactInfo('I have 5000 followers and can deliver in 3 days for 2 revisions');
    expect(r.hadContact).toBe(false);
    expect(r.masked).toBe('I have 5000 followers and can deliver in 3 days for 2 revisions');
  });

  it('leaves clean text untouched', () => {
    const r = maskContactInfo('Sounds great, I will start on the cricket reel today!');
    expect(r.hadContact).toBe(false);
    expect(r.masked).toBe('Sounds great, I will start on the cricket reel today!');
  });
});
