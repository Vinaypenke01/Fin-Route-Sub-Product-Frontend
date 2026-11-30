import { describe, it, expect } from 'vitest';
import { buildContactMessage } from '../src/components/LandingPage.jsx';
import { LANDING_TEXT } from '../src/components/landingContent.js';

const decode = url => decodeURIComponent(new URL(url).searchParams.get('text') ?? '');

describe('contact form WhatsApp link', () => {
  it('goes to the FinRoute number with the details filled in', () => {
    const url = buildContactMessage(LANDING_TEXT.en.contact, {
      name: '  Ravi ', phone: '9000012345', business: 'Sri Sai Finance', town: 'Rampur',
      customers: '50 to 200', message: 'Can I see a demo?',
    });
    expect(url.startsWith('https://wa.me/918978388567?text=')).toBe(true);
    const text = decode(url);
    expect(text).toContain(LANDING_TEXT.en.contact.msgIntro);
    expect(text).toContain('Your name: Ravi');
    expect(text).toContain('Phone number: 9000012345');
    expect(text).toContain('Business name: Sri Sai Finance');
    expect(text).toContain('Town / area: Rampur');
    expect(text).toContain('Number of customers: 50 to 200');
    expect(text.endsWith('Can I see a demo?')).toBe(true);
  });

  it('leaves out empty fields and keeps & and # safe', () => {
    const url = buildContactMessage(LANDING_TEXT.en.contact, { name: 'A & B #1' });
    const text = decode(url);
    expect(text).toContain('Your name: A & B #1');
    expect(text).not.toContain('Phone number');
    expect(text).not.toContain('Business name');
  });

  it('writes the message in Telugu when the page is in Telugu', () => {
    const text = decode(buildContactMessage(LANDING_TEXT.te.contact, { name: 'రాము' }));
    expect(text).toContain(LANDING_TEXT.te.contact.msgIntro);
    expect(text).toContain('మీ పేరు: రాము');
  });
});
