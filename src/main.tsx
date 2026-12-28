import { NuqsAdapter } from 'nuqs/adapters/react-router/v8';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { StoreProvider } from './store';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StoreProvider>
    <BrowserRouter basename="/app">
      <NuqsAdapter>
        <Layout />
      </NuqsAdapter>
    </BrowserRouter>
  </StoreProvider>,
);
