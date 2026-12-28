# 아키텍처 및 코드 규칙

## 확정된 방향
- 프런트엔드: React
- 백엔드: Java 21 + Spring Boot 3.4.x (프로젝트 착수 시 확정)
- 빌드 도구: Maven
- 데이터 접근: MyBatis
- 스키마·인덱스 변경 이력: Flyway SQL 마이그레이션
- 데이터베이스: MSSQL
- 전체 설계 패턴: 프런트엔드·백엔드 분리형 MVC
- 프런트엔드는 Spring Boot REST API와 연동한다.
- Spring Boot와 MSSQL은 MyBatis Mapper를 통해 연동한다. JDBC 드라이버 및 각 라이브러리 버전은 `pom.xml` 버전 고정(Spring Boot parent 기준)을 따른다.
- 로깅·민감정보 마스킹·에러 응답은 `docs/logging.md`, 환경별 설정(`loc`/`dev`/`prod`)·CI/CD는 `docs/environments.md`를 따른다.
- MyBatis SQL은 Mapper XML에 작성하고 `#{param}` 바인딩을 사용한다. 문자열 결합으로 SQL을 만들지 않으며 `${...}` 치환은 사용하지 않는다.

## 디자인 패턴
- 기본 패턴: MVC (프런트엔드·백엔드 분리형).
- MVC 구성요소의 책임과 프런트엔드/백엔드별 적용 범위:
  - 백엔드(Spring Boot): `Controller`(요청 수신·입력 검증·응답 반환) → `Service`(업무 규칙·트랜잭션 제어) → `Mapper`(MyBatis를 통한 DB 접근) + 요청/응답 DTO.
  - 프런트엔드(React): `Page/Component`(View, 화면 렌더링) → `Hook/State`(상태·화면 제어) → `API Client`(백엔드 API 호출 전담).
- 추가 패턴 도입 기준 및 허용 목록: 엄격 적용한다. 기본 MVC + `Service`/`Mapper` 외 별도 디자인 패턴(Factory·Observer·Strategy 등)은 임의로 도입하지 않으며, 필요 시 사전 승인을 받는다.

## 레이어 분리
- 프런트엔드 레이어와 백엔드 레이어의 책임은 위 MVC 구성요소의 책임 기준을 따른다.
- Spring Boot 계층의 경계: `Controller`는 HTTP 입출력·요청 검증만, `Service`는 업무 규칙·트랜잭션만, `Mapper`는 DB 조회·저장만 담당한다.
- 계층 간 호출·데이터 전달 규칙: `Controller → Service → Mapper` 한 방향 호출을 엄격히 지킨다. `Controller → Mapper` 직접 호출을 금지한다. DB 조회 결과를 API 응답으로 그대로 노출하지 않고 요청/응답 DTO로 변환한다.
- MSSQL 스키마·쿼리 소유 위치: 스키마·인덱스 변경은 `backend/src/main/resources/db/migration/`의 Flyway 마이그레이션, 조회·저장 SQL은 `backend/src/main/resources/mappers/`의 MyBatis Mapper XML이 소유한다.
- 트랜잭션 세부 규칙:
  - Spring 트랜잭션 경계는 `Service` 메서드에 둔다. 예외 발생 시 해당 트랜잭션 전체를 롤백한다.
  - `Mapper`에서 트랜잭션을 직접 커밋하거나 관리하지 않는다.
  - 기본 격리 수준: MSSQL 기본인 `READ COMMITTED`를 사용한다. 동시 조회 락 이슈가 크면 DBA와 협의해 `RCSI`를 검토한다.
  - 대량 배치·집계 작업의 청크 단위 트랜잭션은 별도 검토 후 명시적으로 적용한다.

## 네이밍 컨벤션
- Java 패키지는 소문자, 클래스·인터페이스·열거형은 `PascalCase`, 메서드·변수는 `camelCase`, 상수는 `UPPER_SNAKE_CASE`를 사용한다.
- React 컴포넌트·파일·변수: 컴포넌트와 컴포넌트 파일은 `PascalCase`, 변수·함수·훅(`use*`)은 `camelCase`.
- API 경로·요청/응답 필드: 경로는 `/api/v1/...` 복수형 `kebab-case`, JSON 요청/응답 필드는 프런트엔드에 맞춘 `camelCase`를 사용한다.
- MSSQL 테이블·컬럼·인덱스: 테이블·컬럼은 `UPPER_SNAKE_CASE`(예: `TB_ORDER`, `USER_ID`), 인덱스·제약조건은 접두어 `PK_` / `FK_` / `IX_`를 사용한다.

## 가독성·제어문 표준 (운영 이관 기준)
- 원칙: 코드 줄 수를 줄이는 것보다, 운영 이관 후 신입·운영자가 쉽게 읽고 디버깅할 수 있는 평이한 코드를 우선한다.
- 공통 금지:
  - 중첩 삼항 연산자(`a ? b : c ? d : e`) 금지 → 명확한 `if / else if / else` 블록을 사용한다.
  - 중괄호·줄바꿈을 생략한 한 줄 조건문 금지 → Java와 TypeScript 모두 블록을 명시한다.
  - 복잡한 메서드 체이닝·`reduce`·스트림 연산으로 업무 흐름을 압축하지 않는다 → 여러 단계의 변환·조건·누적은 일반 `for` 루프로 풀어 쓴다.
  - 뜻을 알 수 없는 축약 변수명(`d`, `tmp`, `x1`) 금지(단, 루프 인덱스 `i`, `j`는 허용).
  - 깊은 중첩(`if` 안의 `if` 3단 이상) 금지 → 조기 반환(Early Return)으로 평탄화한다.
- 함수·메서드명은 역할과 동작이 드러나도록 작성하며, 가독성을 희생해 임의로 줄이지 않는다.
- 기존 코드 수정 시 함수·메서드명을 임의로 바꾸지 않고, 읽기 쉬운 `for`·`if` 블록과 조건식을 줄 수만을 이유로 축약·압축·한 줄화하지 않는다. 주변 코드의 명시적 작성 방식을 유지한다.
- 타입·프레임워크 어노테이션은 가독성을 위해 임의로 약칭·축약하지 않는다. 기존 표기와 프레임워크의 정확한 이름을 유지한다.

### 어노테이션 절제 규칙
- 원칙: 코드 줄 수를 줄이려고 어노테이션 뒤에 숨겨진 흐름을 만들지 않는다. 처음 보는 운영자도 호출 흐름을 위에서 아래로 따라갈 수 있어야 한다.
- 허용: 프레임워크가 필수·표준으로 제공하는 최소한의 어노테이션만 사용한다. 예: `@RestController`, `@RequestMapping`, `@Service`, `@Transactional`, `@Mapper`, `@Valid`.
- 금지: 업무 규칙·권한·로깅·캐싱·재시도 등을 **커스텀 어노테이션으로 숨겨 남발하는 것** → `Service` 내부에서 **명시적 함수 호출**로 풀어쓴다.
- 예외: 반복되는 공통 동작 때문에 커스텀 어노테이션이 꼭 필요하면 도입 전 사전 승인을 받고, 파일 상단에 동작 요약과 호출 흐름을 남긴다.

### Java
```java
// 권장: 누적·집계는 일반 for 루프로 풀어 쓴다.
BigDecimal totalAmount = BigDecimal.ZERO;
for (int itemIndex = 0; itemIndex < items.size(); itemIndex++) {
    OrderItem item = items.get(itemIndex);
    if (item.isActive()) {
        totalAmount = totalAmount.add(
                item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
    }
}

// 권장: 조건 분기는 if / else if / else 블록으로 쓴다.
String statusLabel;
if ("DONE".equals(status)) {
    statusLabel = "완료";
} else if ("WAIT".equals(status)) {
    statusLabel = "대기";
} else {
    statusLabel = "오류";
}
```

### TypeScript
```ts
// 권장: 누적·집계는 일반 for 루프로 풀어 쓴다.
let totalAmount = 0;
for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
  const item = items[itemIndex];
  if (item.active) {
    totalAmount += item.price * item.quantity;
  }
}

// 권장: 조건 분기는 if / else if / else 블록으로 쓴다.
let statusLabel = '오류';
if (status === 'DONE') {
  statusLabel = '완료';
} else if (status === 'WAIT') {
  statusLabel = '대기';
}

// 사용자 등급에 따른 할인율을 반환한다.
// 차단된 사용자는 0을 반환하고, VIP 여부에 따라 할인율을 결정한다.
function getDiscountRate(user: User): number {
  if (user.isBlocked) {
    return 0;
  }
  if (user.grade === 'VIP') {
    return 0.1;
  }
  return 0.03;
}

// 금지: 중첩 삼항, 한 줄 조건문, 복잡한 reduce 체이닝
const label = status === 'DONE' ? '완료' : status === 'WAIT' ? '대기' : '오류';
if (isReady) submit();
const total = items
  .filter((item) => item.active)
  .map((item) => item.price * item.quantity)
  .reduce((sum, amount) => sum + amount, 0);
```

- 검수 기준: 위 "금지" 형태의 코드는 리뷰에서 지적하고 "권장" 형태로 고친다.

## 허용 예시
- 합의된 MVC 책임 안에서 코드를 배치한다. 예: `OrderController`(요청 검증) → `OrderService`(업무 규칙·트랜잭션) → `OrderMapper`(Mapper XML의 바인딩된 SQL 실행).
- 서비스 계층에서 조회 결과를 API 응답 DTO로 변환하고, React는 `api/orders.ts` 같은 API Client 모듈로만 백엔드를 호출한다.

## 금지 예시
- `Controller` 안에 업무 규칙·SQL 쿼리·트랜잭션 관리를 직접 작성하는 것.
- `Mapper`에서 트랜잭션을 직접 커밋하거나 `Controller → Mapper`를 직접 호출하는 것.
- DB 조회 결과 객체를 API 응답으로 그대로 반환하는 것.
- 문자열 결합 또는 MyBatis `${...}` 치환으로 SQL을 조립하는 것(SQL 인젝션 위험).
- React `Page`/`Component` 안에서 `fetch`/`axios`로 API URL을 직접 하드코딩하는 것.
- 사전 승인 없이 Factory·Observer·Strategy 등 추가 디자인 패턴을 임의로 도입하는 것.
- 합의 없이 새 패턴·계층·데이터 접근 방식을 추가하거나 TBD 선택을 임의로 확정하는 것.
