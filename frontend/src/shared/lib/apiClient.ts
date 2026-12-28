import axios from 'axios';
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export interface ApiError {
  status: number;
  message: string;
}

// 모든 API 요청이 공유하는 단일 Axios 인스턴스다.
// 기본 경로를 `/api/v1`으로 고정하고 요청 제한 시간을 10000ms로 둔다.
export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
});

// 모든 요청에 공통으로 붙일 헤더를 설정한다.
// 응답 형식을 JSON으로 요청하고, 설정된 요청 구성을 그대로 반환한다.
function attachCommonHeaders(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  config.headers.set('Accept', 'application/json');
  return config;
}

// 성공한 응답을 다음 처리로 그대로 넘긴다.
// 응답 데이터를 바꾸지 않고 받은 응답 객체를 그대로 반환한다.
function passThroughResponse(response: AxiosResponse): AxiosResponse {
  return response;
}

// 실패한 응답을 화면에서 쓰는 공통 ApiError 형태로 정규화한다.
// 응답이 없으면 상태 코드 0을, 서버 메시지가 없으면 기본 안내 문구를 넣어 거부한다.
function normalizeApiError(error: AxiosError<{ message?: string }>): Promise<never> {
  const response = error.response;
  const apiError: ApiError = {
    status: response?.status ?? 0,
    message: response?.data?.message ?? '요청을 처리하지 못했습니다.',
  };
  return Promise.reject(apiError);
}

apiClient.interceptors.request.use(attachCommonHeaders);
apiClient.interceptors.response.use(passThroughResponse, normalizeApiError);
