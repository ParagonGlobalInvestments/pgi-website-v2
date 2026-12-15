import { linkedInPhotoUrl, linkedInUsername } from './linkedinPhoto';

describe('linkedInUsername', () => {
  it.each([
    ['https://www.linkedin.com/in/jane-doe', 'jane-doe'],
    ['https://linkedin.com/in/jane-doe/', 'jane-doe'],
    ['linkedin.com/in/jane-doe?utm=x', 'jane-doe'],
    ['https://LinkedIn.com/in/Jane#about', 'Jane'],
  ])('reads %s', (url, expected) => {
    expect(linkedInUsername(url)).toBe(expected);
  });

  it.each([null, undefined, '', 'https://linkedin.com/company/pgi', 'jane'])(
    'returns null for %p',
    url => {
      expect(linkedInUsername(url)).toBeNull();
    }
  );
});

describe('linkedInPhotoUrl', () => {
  it('builds the unavatar URL', () => {
    expect(linkedInPhotoUrl('https://linkedin.com/in/jane-doe')).toBe(
      'https://unavatar.io/linkedin/jane-doe'
    );
  });

  it('returns null without a profile URL', () => {
    expect(linkedInPhotoUrl(null)).toBeNull();
  });
});
