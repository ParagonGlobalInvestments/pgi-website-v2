import '@testing-library/jest-dom';

import { render, screen } from '@testing-library/react';
import Contact from './page';

jest.mock('@/components/reactbits/TextAnimations/ShinyText/ShinyText', () => ({
  __esModule: true,
  default: ({ text }: { text: string }) => <span>{text}</span>,
}));

jest.mock(
  '@/components/reactbits/TextAnimations/DecryptedText/DecryptedText',
  () => ({
    __esModule: true,
    default: ({ text }: { text: string }) => <span>{text}</span>,
  })
);

it('explains that no form is available and offers existing contact links', () => {
  const { container } = render(<Contact />);

  expect(
    screen.getByText(/the contact form is unavailable/i)
  ).toBeInTheDocument();
  expect(container.querySelector('form, input, textarea')).toBeNull();
  expect(
    screen.queryByText(/thank you for your message/i)
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole('link', { name: 'See contact links' })
  ).toHaveAttribute('href', '#other-contacts');
  expect(
    screen.getByRole('link', { name: 'See chapter contact links' })
  ).toHaveAttribute('href', '#other-contacts');
  expect(screen.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/company/paragoninvestments'
  );
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
    'href',
    'https://www.instagram.com/paragoninvestmentsglobal/'
  );
});
