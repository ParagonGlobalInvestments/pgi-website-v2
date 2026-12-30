import '@testing-library/jest-dom';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fill(topic: string, school = 'NYU') {
  type(/reaching out about/i, topic);
  type(/^name/i, 'Ada');
  type(/^email/i, 'ada@example.com');
  type(/^school/i, school);
  type(/^message/i, 'Hello');
}

const send = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

it('confirms only after the API accepts the message', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ success: true }),
  });
  render(<Contact />);
  fill('chapter');
  send();

  expect(
    await screen.findByText(/we received your message/i)
  ).toBeInTheDocument();
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('/api/contact');
  expect(JSON.parse(init.body)).toMatchObject({
    topic: 'chapter',
    name: 'Ada',
    email: 'ada@example.com',
    school: 'NYU',
    message: 'Hello',
  });
});

it('keeps what was typed and shows an error when sending fails', async () => {
  fetchMock.mockResolvedValue({
    ok: false,
    status: 500,
    json: async () => ({ success: false, error: 'x' }),
  });
  render(<Contact />);
  fill('general');
  send();

  expect(await screen.findByText(/could not be sent/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/^message/i)).toHaveValue('Hello');
  expect(screen.queryByText(/we received your message/i)).toBeNull();
});

it('requires a school except for sponsorships', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ success: true }),
  });
  render(<Contact />);
  fill('general', '');
  send();
  expect(await screen.findByText('School is required')).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();

  type(/reaching out about/i, 'sponsorship');
  await waitFor(() =>
    expect(screen.queryByText('School is required')).toBeNull()
  );
  send();
  expect(
    await screen.findByText(/we received your message/i)
  ).toBeInTheDocument();
});
