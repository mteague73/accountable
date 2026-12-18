import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { makeQueryClient } from './api/queries';
import { routes } from './routes';
import './theme.css';

// When Vite stops and starts again, or the computer wakes up, it reloads the page. That would lose a
// half-filled form, and Vite waits for this listener first, so a promise that never ends prevents it.
import.meta.hot?.on('vite:ws:disconnect', () => new Promise(() => {}));

const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider locale="en-US">
      <QueryClientProvider client={makeQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nProvider>
  </StrictMode>,
);
