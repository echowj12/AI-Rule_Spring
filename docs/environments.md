# 환경별 설정 및 CI/CD 표준

`loc`(개발자 로컬) / `dev`(개발 서버) / `prod`(운영 서버) 3개 Spring 프로필을 기본으로 한다.
설정 파일은 `backend/src/main/resources/application*.yml`, 로그는 `logback-spring.xml`, 환경변수 예시는 루트 `.env.example`을 따른다.
로그 내용·마스킹 규칙은 `docs/logging.md`를 따른다.

## 프로필 선택

- 기본 프로필(`spring.profiles.default`): `loc`
- 실행 시 지정: 환경변수 `SPRING_PROFILES_ACTIVE=dev` 또는 실행 인자 `--spring.profiles.active=dev`
- `prod`는 배포 파이프라인(CI/CD)에서만 지정하고 로컬에서 실행하지 않는다.
- 실제 비밀값은 `application*.yml`에 쓰지 않고 환경변수로만 주입한다.

## 환경별 차이 비교표

| 항목 | `loc` (개발자 로컬) | `dev` (개발 서버) | `prod` (운영 서버) |
| --- | --- | --- | --- |
| Spring Profile | `loc` (기본값) | `dev` | `prod` |
| 로그 레벨(루트 / 앱 패키지) | `INFO` / `DEBUG` | `INFO` / `DEBUG` | `INFO` / `INFO` |
| 로그 출력 | 콘솔만 | 콘솔 + 일별 롤링 파일 | 콘솔 + 일별 롤링 파일(용량·보관 기간 제한) |
| 로그 파일 위치 | 없음(콘솔) | `${LOG_DIR}/app.log` | `${LOG_DIR}/app.log` |
| Swagger/OpenAPI | 활성(`/swagger-ui.html`, `/v3/api-docs`) | 활성(개발 서버 접근 제한 필요) | **비활성** |
| DB | 로컬·개인 개발 DB(`DB_HOST` 기본 `localhost`) | 개발 DB(`DB_HOST` 환경변수 필수) | 운영 DB(`DB_HOST` 환경변수 필수) |
| DB 커넥션 풀(HikariCP) | `maximum-pool-size: 5`, `minimum-idle: 2` | `maximum-pool-size: 10`, `minimum-idle: 5` | `maximum-pool-size: 30`(실측 후 튜닝), `minimum-idle: 10`, `connection-timeout: 30000`, `max-lifetime: 1800000`, `leak-detection-threshold: 60000` |
| CORS 허용 Origin | `http://localhost:5173` 등 로컬 개발 주소만 | 개발 프런트 도메인만(`CORS_ALLOWED_ORIGINS`) | 운영 프런트 도메인만(`CORS_ALLOWED_ORIGINS`, 와일드카드 `*` 금지) |
| 쿠키 보안 | `http-only: true`, `secure: false`, `same-site: lax` | `http-only: true`, `secure: true`, `same-site: lax` | `http-only: true`, `secure: true`, `same-site: strict` |
| 에러 상세 노출 | 검증 메시지 + 내부 예외 메시지 허용, 스택트레이스는 요청 파라미터(`trace=true`)일 때만 | 검증 메시지 + 내부 예외 메시지 허용, 스택트레이스 비노출 | 검증 메시지만, 내부 예외·SQL·스택트레이스 비노출(`include-message/stacktrace: never`) |
| Flyway | 기동 시 자동 마이그레이션(`clean-disabled: true`) | 기동 시 자동 마이그레이션(`validate-on-migrate: true`) | 기동 시 자동 마이그레이션(`validate-on-migrate: true`). DB 변경 승인을 배포와 분리해야 하면 `FLYWAY_ENABLED=false`로 두고 승인된 파이프라인 단계에서 별도 실행 |
| SQL·매퍼 로그 | 필요 시 `DEBUG` | `INFO` | `WARN` |

- 위 값은 `application-loc.yml`, `application-dev.yml`, `application-prod.yml`에 반영되어 있다.
- Swagger/OpenAPI 설정(`springdoc.*`)은 `springdoc-openapi` 의존성을 사용할 때 적용된다. 의존성은 `pom.xml`에 프로젝트 착수 시 버전을 고정해 추가한다.
- `app.cors.allowed-origins`, `app.cors` 키는 애플리케이션 코드에서 읽는 사용자 정의 설정이다. 코드에서는 허용 Origin 목록이 비어 있으면 전체 허용으로 대체하지 말고 CORS 허용을 하지 않는다.
- 운영 DB 커넥션 풀 값은 DB 사양·APM 실측 후 조정한다.
- 운영에서 `CORS_ALLOWED_ORIGINS`가 비어 있으면 CORS 허용을 하지 않는다(전체 허용으로 대체하지 않는다).

## CI/CD 파이프라인 표준 단계

도구는 GitHub Actions 또는 Jenkins 중 프로젝트에서 정한 하나를 쓴다. 단계 순서와 통과 조건은 도구와 무관하게 같다.

| 순서 | 단계 | 하는 일 | 실패 시 |
| --- | --- | --- | --- |
| 1 | 빌드 | `mvn -f backend/pom.xml -B clean compile`, `cd frontend && npm ci && npm run build` | 파이프라인 중단 |
| 2 | 단위 테스트 | `mvn -f backend/pom.xml -B test`, 프런트 설정된 테스트 실행 | 파이프라인 중단 |
| 3 | 정적 분석·검증 | `cd frontend && npm run lint`, (백엔드 정적 분석 도구가 프로젝트에 있으면 추가), 비밀값·`System.out` 혼입 점검 | 파이프라인 중단 |
| 4 | 패키징 | `mvn -f backend/pom.xml -B package -DskipTests`로 JAR 생성, 필요 시 Docker 이미지 빌드·푸시 | 배포 중단 |
| 5 | `dev` 자동 배포 | `dev` 프로필로 배포 후 헬스 체크(`/actuator/health`) 확인 | `prod` 배포 차단 |
| 6 | `prod` 수동 승인 배포 | 승인자가 배포를 승인한 뒤에만 실행. `prod` 프로필로 배포, 헬스 체크·스모크 테스트 | 롤백 검토 |

- `main` 브랜치 머지 후 자동으로 실행하는 것을 기준으로 한다. `prod` 배포(6단계)는 반드시 사람 승인(gate)을 거친다.
- 시크릿은 저장소가 아니라 CI/CD의 Secrets 값으로 주입한다(`DB_PASSWORD`, `CORS_ALLOWED_ORIGINS` 등).
- 배포 산출물은 커밋·태그·이미지 다이제스트를 함께 기록해 어떤 버전이 배포됐는지 추적한다.

### 기본 예시: GitHub Actions

프로젝트에서 GitHub Actions를 고르면 아래 형태를 기본으로 쓴다. Jenkins를 고르면 같은 순서를 파이프라인 스테이지로 옮긴다.

```yaml
name: ci-cd

on:
  push:
    branches: [main]

jobs:
  build-test-verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '21'
          cache: maven
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - name: Backend build and test
        run: mvn -f backend/pom.xml -B clean test
      - name: Frontend dependencies, lint, build
        run: |
          cd frontend
          npm ci
          npm run lint
          npm run build

  deploy-dev:
    needs: build-test-verify
    runs-on: ubuntu-latest
    environment: dev
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '21'
          cache: maven
      - run: mvn -f backend/pom.xml -B package -DskipTests
      - name: Deploy to dev
        run: echo "dev 서버 배포 명령으로 교체한다 (예: scp/rsync 후 systemctl restart 또는 docker compose up -d)"
      - name: Health check
        run: echo "curl -f http://<dev-host>/actuator/health 로 교체한다"

  deploy-prod:
    needs: deploy-dev
    runs-on: ubuntu-latest
    environment: prod
    steps:
      - uses: actions/checkout@v4
      - name: Confirm manual approval
        run: echo "environment: prod 의 required reviewers 승인 후에만 이 작업이 실행된다"
      - name: Deploy to prod
        run: echo "운영 서버 배포 명령으로 교체한다 (예: 배포 스크립트 또는 blue-green 전환)"
      - name: Health check
        run: echo "curl -f http://<prod-host>/actuator/health 로 교체한다"
```

- Jenkins를 쓰면 `build-test-verify` → `deploy-dev`를 자동 스테이지로, `deploy-prod`를 입력 승인(input)이 있는 스테이지로 둔다.
- 각 배포 스테이지의 서버 접속 정보·배포 스크립트는 프로젝트 인프라 확정 후 채운다. 이 문서에는 실제 호스트·계정·키를 적지 않는다.
- 백엔드 정적 분석 도구(Checkstyle·SpotBugs·SonarQube 등)는 도입 시 3단계에 명령을 추가한다. 도입 전에는 실행하지 않는다.

## 배포 방식

### JAR 실행 (기본)

- `pom.xml`의 `<java.version>21</java.version>`을 필수로 고정한다. 빌드·실행 JDK 모두 21을 쓴다.
- 패키징: `mvn -f backend/pom.xml -B clean package`
- 실행 예시(환경변수는 `.env` 또는 배포 환경의 환경변수로 주입):

```bash
SPRING_PROFILES_ACTIVE=prod \
SERVER_PORT=8080 \
DB_HOST=change-me DB_PORT=1433 DB_NAME=change-me DB_USER=change-me DB_PASSWORD=change-me \
CORS_ALLOWED_ORIGINS=https://change-me.example.com \
LOG_DIR=/var/log/app \
java -jar backend/target/app.jar
```

- 서비스 등록·재시작은 서버 환경의 프로세스 관리자(systemd 등)로 관리하고, 표준 출력·파일 로그는 `LOG_DIR`로 모은다.

### Docker (선택)

- JVM 베이스 이미지는 Java 21 이미지(예: `eclipse-temurin:21-jre`)를 쓴다.
- 환경변수는 `docker run --env-file .env` 또는 오케스트레이터의 시크릿으로 주입한다. 이미지 안에 `.env`를 넣거나 비밀값을 `ENV`로 굽지 않는다.
- 로그 파일을 유지하려면 `LOG_DIR`을 볼륨으로 마운트하거나 표준 출력 로그를 수집기로 보낸다.

## 보안 주의

- 실제 비밀번호·API 키·토큰·사내 IP·도메인·계정은 저장소(문서·주석·설정 파일·테스트 포함)에 커밋하지 않는다.
- 로컬에서는 `.env`(Git 제외, `.gitignore`의 `.env`, `.env.*`), 배포에서는 CI/CD Secrets·서버 환경변수·볼트만 사용한다.
- `.env.example`에는 키 이름과 안전한 placeholder(`change-me`, `localhost`)만 둔다.
- `.gitignore`가 `.env`, `.env.*`, `!.env.example`, `*.log`, `backend/target/`, `frontend/node_modules/`, `frontend/dist/`를 제외하는지 확인한다.
- 저장소가 `PUBLIC`으로 공개되어 있어도 위 규칙으로 시크릿이 노출되지 않아야 한다.
- 비밀값이 한 번이라도 커밋되면 파일 삭제만으로 끝내지 않고 해당 비밀값을 폐기·재발급한다.
