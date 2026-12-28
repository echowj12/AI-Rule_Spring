import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './app/providers';
import { router } from './app/router';
import './index.css';

// 루트 엘리먼트에 React 앱을 마운트한다.
// `#root`가 없으면 오류를 던지고, 있으면 전역 Provider와 라우터로 감싸 렌더링한다.
function mountApp() {
  const rootElement = document.getElementById('root');
  if (rootElement === null) {
    throw new Error('루트 엘리먼트(#root)를 찾을 수 없습니다.');
  }
  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

mountApp();
