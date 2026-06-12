import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

test('returns different answers for different prompts', async () => {
  render(<App />);

  const input = screen.getByPlaceholderText(/ask anything about coding/i);
  const sendButton = screen.getByRole('button', { name: /send message/i });

  fireEvent.change(input, { target: { value: 'Explain binary search' } });
  expect(await screen.findByDisplayValue('Explain binary search')).toBeInTheDocument();
  fireEvent.click(sendButton);

  await waitFor(() =>
    expect(document.querySelector('.messages')?.textContent).toContain('search space in half')
  );

  fireEvent.change(input, { target: { value: 'Help me with React state' } });
  expect(await screen.findByDisplayValue('Help me with React state')).toBeInTheDocument();
  fireEvent.click(sendButton);

  await waitFor(() =>
    expect(document.querySelector('.messages')?.textContent).toContain('component structure, state flow')
  );
});
