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

let mockToken: string | null = 'token';
jest.mock('./TurnstileWidget', () => ({
  TurnstileWidget: ({ onToken }: { onToken: (t: string | null) => void }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react').useEffect(() => onToken(mockToken), [onToken]);
    return null;
  },
}));

const fetchMock = jest.fn();

beforeEach(() => {
  mockToken = 'token';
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
    turnstileToken: 'token',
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

it('does not send until the bot check passes', async () => {
  mockToken = null;
  render(<Contact />);
  fill('general');
  send();
  expect(await screen.findByText(/not a bot/i)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

it('asks for the school name when Other is chosen', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ success: true }),
  });
  render(<Contact />);
  expect(screen.queryByLabelText(/^your school/i)).toBeNull();
  fill('chapter', 'other');
  send();
  expect(
    await screen.findByText("Your school's name is required")
  ).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();

  type(/^your school/i, 'Duke');
  send();
  expect(
    await screen.findByText(/we received your message/i)
  ).toBeInTheDocument();
  const body = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(body.school).toBe('Duke');
  expect(body).not.toHaveProperty('otherSchool');
});

it('ignores a typed school after switching back to a listed one', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ success: true }),
  });
  render(<Contact />);
  fill('general', 'other');
  type(/^your school/i, 'Duke');
  type(/^school/i, 'UChicago');
  send();
  expect(
    await screen.findByText(/we received your message/i)
  ).toBeInTheDocument();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).school).toBe('UChicago');
});
