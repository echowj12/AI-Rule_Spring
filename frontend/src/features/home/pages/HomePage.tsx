// 템플릿의 첫 화면 안내를 표시한다.
// 라우트 `/`에 연결된 정적 화면으로, 기능 추가 위치와 API 호출 규칙만 안내한다.
export function HomePage() {
  return (
    <main className="min-h-screen bg-canvas px-4 py-6">
      <section className="mx-auto max-w-3xl rounded-lg border border-border bg-surface p-4">
        <h1 className="text-[20px] font-bold leading-tight text-fg">app</h1>
        <p className="mt-2 text-[13.5px] text-muted">
          React + Vite + TypeScript 프런트엔드 템플릿의 시작 화면입니다.
        </p>
        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
            <dt className="w-36 shrink-0 font-semibold text-fg">새 화면·기능</dt>
            <dd className="text-muted">
              <span className="mono text-fg">{'src/features/<domain>/'}</span> 아래에 pages·components·hooks·api·schemas
              폴더로 추가합니다.
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
            <dt className="w-36 shrink-0 font-semibold text-fg">API 호출</dt>
            <dd className="text-muted">
              <span className="mono text-fg">src/shared/lib/apiClient.ts</span>의 단일 Axios 인스턴스만 사용합니다.
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
            <dt className="w-36 shrink-0 font-semibold text-fg">공통 UI·타입</dt>
            <dd className="text-muted">
              <span className="mono text-fg">src/shared/ui</span>,{' '}
              <span className="mono text-fg">src/shared/types</span>에 둡니다.
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
            <dt className="w-36 shrink-0 font-semibold text-fg">디자인 토큰</dt>
            <dd className="text-muted">
              색상은 <span className="mono text-fg">src/styles/tokens.css</span>의 CSS 변수만 참조합니다.
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
