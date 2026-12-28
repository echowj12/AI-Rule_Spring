---
name: init-project
description: 새 프로젝트를 템플릿 저장소(AI-Rule_Spring)에서 시작할 때 프로젝트명·백엔드 Java 패키지명·DB명을 일괄 치환하고 초기 뼈대를 세팅할 때 사용한다.
---

# 새 프로젝트 초기 세팅

템플릿의 자리표시자(`app`, `com.example.app`, `change-me`)를 새 프로젝트 값으로 바꾸고 초기 뼈대를 세운다. 치환 전에 값을 확인하고, 바꾼 뒤에는 검증 결과를 보고한다.

1. **값을 확인한다(필수).** 치환을 시작하기 전에 사용자에게 아래 3가지를 묻는다. 답을 추측으로 채우지 않으며, 확정되지 않은 값은 `[TBD: ...]`로 두고 보고한다.
   - 프로젝트명: 영문 소문자·하이픈 권장(예: `order-admin`). Maven `artifactId`/`name`, `APP_NAME` 기본값, `frontend/package.json`의 `name`, `frontend/index.html`의 `title`에 쓴다.
   - 백엔드 Java 패키지명: 소문자 점 표기(예: `com.acme.order`). `com.example.app`을 대체한다.
   - DB명: MSSQL 데이터베이스 이름(예: `order_db`). `DB_NAME`의 `change-me`를 대체한다.

| 자리표시자 | 바꿀 값 | 나타나는 곳 |
| --- | --- | --- |
| `app` | 프로젝트명 | `backend/pom.xml`의 `artifactId`·`name`, `.env.example`의 `APP_NAME`, 각 설정의 `${APP_NAME:app}` 기본값, `logback-spring.xml`의 `app.log` 파일명, `frontend/package.json`의 `"name": "app"`, `frontend/index.html`의 `<title>app</title>` |
| `com.example.app` | Java 패키지명 | `backend/pom.xml`의 `groupId`, `application*.yml`의 로거 이름·`MYBATIS_TYPE_ALIASES_PACKAGE` 기본값 |
| `change-me` | DB명 (단 `DB_NAME`만) | `application.yml`의 `${DB_NAME:change-me}`, `.env.example`의 `DB_NAME` |

- `.env.example`의 `DB_USER`·`DB_PASSWORD`에 있는 `change-me`는 DB 계정 placeholder다. 실제 비밀번호로 바꾸지 말고 그대로 두거나 `[TBD: DB 계정]`으로 둔다.
- 치환 후 `app`·`example` 같은 일반 문자열은 주석·로그 이름에도 있으므로, 바꿀 대상이 프로젝트 식별자인지 확인하고 일괄 치환한다.

2. **치환 대상 파일을 점검한다.** 아래 파일을 모두 열어 자리표시자가 남지 않았는지 확인한다.
   - [ ] `backend/pom.xml`
   - [ ] `backend/src/main/resources/application.yml`
   - [ ] `backend/src/main/resources/application-loc.yml`
   - [ ] `backend/src/main/resources/application-dev.yml`
   - [ ] `backend/src/main/resources/application-prod.yml`
   - [ ] `backend/src/main/resources/logback-spring.xml`
   - [ ] `frontend/package.json`의 `"name": "app"`
   - [ ] `frontend/index.html`의 `<title>app</title>`
   - [ ] `.env.example`

3. **초기 뼈대를 세운다.** `docs/architecture.md`의 패키지·계층 규칙에 맞춰 아래 디렉터리를 만들고, 필요하면 `.gitkeep`으로 빈 디렉터리를 유지한다.
   - `backend/src/main/java/<패키지 경로>` (예: `backend/src/main/java/com/acme/order`)
   - `backend/src/main/resources/mappers/` (MyBatis Mapper XML)
   - `backend/src/main/resources/db/migration/` (Flyway SQL)

4. **브랜치와 커밋을 지킨다.** `docs/methodology.md`에 따라 기준 브랜치는 `main`, 작업 브랜치는 `feat/project-setup`으로 만든다. 커밋은 Conventional Commits(`feat:`, `chore:` 등) 형식으로 기능 단위로 나누고, PR 리뷰 후 Merge Commit으로 병합한다. 요청 없이 커밋·푸시하지 않는다.

5. **보안을 지킨다.**
   - `.env`는 커밋하지 않는다(`.gitignore` 확인). 실제 비밀번호·IP·토큰·도메인은 `.env`나 CI/CD Secrets에만 두고, 템플릿·문서·커밋 메시지에 남기지 않는다.
   - 이 저장소는 PUBLIC일 수 있으므로 치환 결과에 실제 고객사·내부 정보가 들어가지 않았는지 확인한다.

6. **검증하고 보고한다.**
   - `backend/pom.xml`을 XML 파서로 검증한다: `python3 -c "import xml.etree.ElementTree as ET; ET.parse('backend/pom.xml')"`
   - 남은 자리표시자를 검색한다: `grep -rn -E "com\.example\.app|change-me|APP_NAME=app" backend .env.example` (결과에 `DB_USER`·`DB_PASSWORD`의 `change-me`만 남아 있으면 정상 placeholder다.)
   - `git status`로 변경·추가 파일을 확인한다.
   - 보고에는 변경 파일 목록, 남은 `[TBD]` 항목, `git status` 결과, 실행한 검증 명령과 결과를 적는다.

## 미정 정보 처리
- 프로젝트명·패키지명·DB명 중 하나라도 확정되지 않았으면 해당 자리표시자를 임의로 바꾸지 않고 `[TBD: ...]`로 남긴 채 보고한다.
- 문서에 없는 의존성·레이어·브랜치 정책을 초기 세팅을 이유로 추가하지 않는다.
