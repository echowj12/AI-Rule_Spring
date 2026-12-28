# 프로젝트 작업 지침

## 항상 적용
- 모든 함수와 메서드의 선언 바로 위에 한국어 설명 주석을 2~3줄 작성한다. 첫 줄에는 역할을, 다음 줄에는 입력 처리, 반환값, 상태 변화, 실패 조건 중 호출자가 알아야 할 동작을 구체적으로 적는다. 프레임워크 어노테이션이 있으면 첫 어노테이션 위에 작성하고, 구현을 바꿀 때 주석도 함께 갱신한다.
- 작업 전 요청 범위와 완료 조건을 확인하고, 필요한 파일만 읽어 토큰과 변경 범위를 아낀다.
- 사용자와 확정하지 않은 기술·패턴·정책은 임의로 선택하지 말고 `[TBD: ...]`로 표시하거나 질문한다.
- 기존 구조와 규칙을 우선한다. 요청하지 않은 리팩터링, 파일 삭제, 커밋은 하지 않는다.
- 변경 후 해당 범위의 테스트·검증을 실행하고 결과와 미실행 사유를 보고한다.
- 제어문·조건문은 운영 가독성 우선: 중첩 삼항과 복잡한 스트림 연산 대신 평이한 `for`·`if` 블록을 쓰고, 업무 흐름을 커스텀 어노테이션 뒤에 숨기지 않는다(`docs/architecture.md` 참고).
- 함수·메서드명, `for`·`if` 블록과 조건식, 타입·프레임워크 어노테이션은 가독성을 해치도록 축약·압축·생략하지 않는다. 수정 시 기존 이름과 주변 코드의 명시적 작성 방식을 유지한다(`docs/architecture.md` 참고).

## 확정된 기술 방향
- 프런트엔드: React
- 백엔드: Java 21, Spring Boot 3.4.x (Java 21 LTS 호환, 프로젝트별로 변경 가능하며 버전은 `pom.xml`에서 고정)
- 빌드 도구: Maven
- 데이터 접근: MyBatis
- 스키마 마이그레이션: Flyway
- 데이터베이스: MSSQL
- 패턴/연동: MVC, React ↔ Spring Boot API, Spring Boot ↔ MSSQL (MyBatis)
- SQL은 MyBatis Mapper XML에 작성하고 `#{param}` 바인딩을 사용한다. 문자열 결합으로 SQL을 만들지 않으며, `${...}` 치환은 사용하지 않는다.
- 스키마·인덱스 변경 이력은 Flyway SQL 마이그레이션으로 관리한다.

## 디렉터리 안내
- `docs/architecture.md`: 아키텍처, 패턴, 계층, 네이밍 규칙
- `docs/methodology.md`: 작업 순서, Git 규칙, 완료 기준
- `templates/`: 고객·팀 합의용 산출물 양식
- `.agents/skills/create-feature/SKILL.md`: 새 기능 구현 절차
- `.agents/skills/init-project/SKILL.md`: 새 프로젝트 초기 세팅 절차(프로젝트명·패키지명·DB명 일괄 치환)
- `backend/`: Spring Boot 백엔드 소스 (Java 21, Maven)
- `backend/pom.xml`: Spring Boot 3.4.13 · Java 21 · MyBatis · Flyway · MSSQL · springdoc 의존성 템플릿(`com.example.app`/`app` 자리표시자)
- `backend/src/main/resources/application*.yml`: 공통·환경별(`loc`/`dev`/`prod`) Spring 설정 템플릿
- `backend/src/main/resources/logback-spring.xml`: 프로필별 로그 포맷·롤링 설정
- `backend/src/main/resources/mappers/`: MyBatis Mapper XML 및 SQL
- `backend/src/main/resources/db/migration/`: Flyway SQL 마이그레이션
- `.env.example`: 환경변수 예시(placeholder만). 실제 비밀값은 `.env` 또는 CI/CD Secrets에만 둔다.
- `frontend/`: React + Vite 프런트엔드 소스

## 작업 유형별 참고
- 새 기능: `.agents/skills/create-feature/SKILL.md`를 따른다.
- 새 프로젝트 초기 세팅: `.agents/skills/init-project/SKILL.md`를 따른다.
- 구조·패턴·네이밍 판단: `docs/architecture.md`를 읽는다.
- UI·화면 스타일 판단: `docs/design-system.md`를 읽는다.
- 로깅·민감정보 마스킹·에러 응답 판단: `docs/logging.md`를 읽는다.
- 환경별 설정(`loc`/`dev`/`prod`)·CI/CD·배포 판단: `docs/environments.md`를 읽는다.
- 프런트엔드 구현·폴더 구조 판단: `docs/frontend.md`를 읽는다.
- DB·쿼리·스키마 작업: 먼저 `docs/db-overview.md`만 읽고, 해당 도메인 파일(`docs/db/<domain>.md`)만 추가로 연다. 전체 테이블을 한 번에 스캔하지 않는다.
- 작업 순서·브랜치·완료 판단: `docs/methodology.md`를 읽는다.
- 산출물 작성: 관련 `templates/*.md`만 읽고 복사해 작성한다.
- 단순 수정은 관련 규칙만 확인하고 불필요한 문서를 모두 읽지 않는다.

## 금지 및 확인
- TBD를 임의의 결정으로 바꾸거나 미확정 선택을 사실처럼 문서화하지 않는다.
- 문서에 없는 외부 라이브러리, 레이어, 브랜치 정책을 근거 없이 추가하지 않는다.
- 확인되지 않은 명령을 실행 명령으로 제시하지 않는다.

## 빌드·테스트 명령
- 프런트엔드 설치/빌드: `cd frontend && npm install && npm run build`
- 백엔드 테스트: `mvn -f backend/pom.xml test`
- 백엔드 패키징: `mvn -f backend/pom.xml package`
- 백엔드 실행: `mvn -f backend/pom.xml spring-boot:run`
- 프런트엔드 정적 분석: `cd frontend && npm run lint`
