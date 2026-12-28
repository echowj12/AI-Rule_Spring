import { createBrowserRouter } from 'react-router-dom';
import { HomePage } from '@/features/home/pages/HomePage';

// 앱 전체의 라우트 정의를 만든다.
// 루트 경로 `/`를 초기 안내 화면에 연결하며, 새 화면은 이 배열에 추가한다.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
]);
