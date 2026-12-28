---
name: init-project
description: AI-Rule_Spring 템플릿으로 새 프로젝트를 시작하거나 기존 저장소에 초기 개발 규칙, 편집기 설정, PR 양식과 로컬 환경 설정을 적용할 때 사용한다.
---

# 프로젝트 초기 세팅

1. **대상과 범위를 확인한다.** 이 스킬이 있는 저장소 루트를 템플릿 원본으로 삼고, 사용자가 지정한 대상 루트의 파일과 작업 중인 변경을 확인한다. 원본의 `AGENTS.md`, `docs/architecture.md`, `docs/methodology.md`와 대상의 지침을 읽는다. 대상이 원본과 같으면 누락된 설정만 보완한다. 기존 파일은 차이를 검토해 프로젝트별 값과 사용자 변경을 유지한다.

2. **작업 규칙을 배치한다.** 대상 루트에 `AGENTS.md`와 이 문서가 참조하는 `docs/`, `templates/`, 프로젝트 스킬을 같은 상대 경로로 배치한다. DB 예시를 사용할 때는 `docs/db-overview.md`에서 필요한 도메인만 찾아 실제 스키마와 대조한다. 기술 스택은 Java 21·Spring Boot 3.4.x·Maven·MyBatis·Flyway·MSSQL과 React·Vite를 기준으로 하고, 대상에서 이미 확정한 버전과 선택을 반영한다.

3. **편집기와 PR 양식을 적용한다.** 원본의 `.editorconfig`와 `.github/pull_request_template.md`를 대상의 같은 경로에 적용한다. 기존 PR 양식이 있으면 누락된 항목을 통합한다.
   - 편집기 설정은 UTF-8, LF, 마지막 개행, 기본 공백 2칸, Java·SQL 4칸이다. 줄 끝 공백은 정리하되 Markdown의 강제 줄바꿈용 공백은 보존한다.
   - PR 양식에는 변경 목적과 검증 결과를 적을 공간을 둔다. 체크리스트에는 함수·메서드 선언 또는 첫 어노테이션 위의 한국어 2~3줄 주석, 명시적인 제어문 블록의 가독성, 로그·오류 응답의 민감정보 마스킹, 모바일 375px에서 페이지와 표의 가로 스크롤 확인을 포함한다.

4. **로컬 실행 환경을 준비한다.** `docs/environments.md`와 `docs/logging.md`에 따라 `.env.example`, `.gitignore`, `backend/src/main/resources/application*.yml`, `logback-spring.xml`을 적용한다. 예시 환경변수 이름과 Spring 설정의 참조를 대조하고 실제 비밀값은 로컬 환경변수나 비밀 저장소에 둔다. 로컬 실행에는 `loc` 프로필을 사용한다. 앱 골격까지 요청받으면 백엔드는 `backend/pom.xml`, 프런트엔드는 `frontend/package.json`과 `docs/frontend.md`를 기준으로 구성한다. DB 설치와 실제 스키마 적용은 요청 범위를 확인해 별도로 진행한다.

5. **대상에서 검증하고 결과를 기록한다.** 지침의 참조 경로, EditorConfig의 언어별 설정, PR 체크리스트 네 항목, 로컬 환경 파일의 Git 제외 여부를 확인한다. 실행 가능한 앱이 있으면 `AGENTS.md`와 실제 빌드 파일을 대조해 해당 테스트·빌드·정적 분석을 실행한다. UI를 구성했다면 375px 뷰포트에서 페이지 가로 넘침과 표 내부 스크롤을 확인한다. 적용한 파일, 검증 결과, 실행을 생략한 항목과 사유를 보고한다.
