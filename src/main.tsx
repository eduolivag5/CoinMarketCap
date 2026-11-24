import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

import App from './App';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { hideSplash } from './splash';

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);

// Una vez montada la app, retirar la pantalla de bienvenida (solo existe en móvil, una vez por sesión)
hideSplash();
