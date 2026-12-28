import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

// 전역 TanStack Query 클라이언트를 생성한다.
// 서버 상태 캐시를 앱 전체가 하나의 인스턴스로 공유하도록 기본 설정으로 만든다.
const queryClient = new QueryClient();

interface AppProvidersProps {
  children: ReactNode;
}

// 앱 전체를 감싸는 전역 Provider 묶음이다.
// 하위 화면이 TanStack Query 훅을 사용할 수 있도록 QueryClientProvider를 제공한다.
export function AppProviders({ children }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
