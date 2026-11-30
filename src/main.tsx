import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { loadRemoteCatalog } from './data/remoteCatalog';
import { AccountProvider } from './account/AccountContext';
import './index.css';

const AdminApp = lazy(() => import('./admin/AdminApp'));
const root = createRoot(document.getElementById('root')!);

if (window.location.pathname.startsWith('/admin')) {
  root.render(
    <Suspense fallback={null}>
      <AdminApp />
    </Suspense>
  );
} else {
  loadRemoteCatalog().finally(() =>
    root.render(
      <AccountProvider>
        <App />
      </AccountProvider>
    )
  );
}
