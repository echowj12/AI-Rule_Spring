# 로깅 표준

운영 이관 기준의 로그 레벨, 공통 로그 포맷, 민감정보 마스킹, 공통 에러 응답, 체크포인트를 정리한다.
환경별 로그 출력·보관 설정은 `docs/environments.md`와 `backend/src/main/resources/logback-spring.xml`을 따른다.

## 로그 레벨 기준

| 레벨 | 사용 시점 | 예시 |
| --- | --- | --- |
| `ERROR` | 요청 처리 실패, 예외로 기능이 중단되어 운영자 확인이 필요한 경우 | DB 연결 실패, 처리되지 않은 예외, 외부 연동 실패 |
| `WARN` | 기능은 계속 진행되지만 잠재적 문제·예외 상황으로 기록이 필요한 경우 | 권한 없는 접근 시도, 재시도 성공, 만료된 토큰 사용, 기본값 대체 |
| `INFO` | 업무 흐름의 시작·완료, 상태 변경, 기동·종료 등 운영 추적에 필요한 사건 | 주문 생성 완료, 결재 승인 처리, 애플리케이션 기동 완료 |
| `DEBUG` | 개발·로컬에서 원인 파악을 위해 필요한 상세 값(운영에서 끈다) | 처리 분기 값, 조회 조건 요약, 외부 호출 응답 코드 |

- 예외는 잡아서 삼키지 않는다. 다시 던지거나 `ERROR` 로그를 남긴 뒤 공통 에러 응답으로 변환한다.
- 같은 예외를 여러 계층에서 중복으로 `ERROR` 로그로 남기지 않는다. 최종 처리 지점(전역 예외 처리)에서 한 번 남긴다.
- 로그 레벨은 환경별 설정(`application-<profile>.yml`, `logback-spring.xml`)으로만 바꾼다. 코드에 환경 분기(`if (prod) log...`)를 넣지 않는다.
- `DEBUG` 로그에도 개인정보·비밀값을 남기지 않는다.
- 반복문 안에서 대량으로 호출되는 경로의 로그는 건수·요약 형태로 남긴다.

## 공통 로그 포맷

```text
[시간][레벨][traceId][userId][logger] 메시지
```

```text
[2026-01-01 09:00:00.123][INFO ][a1b2c3d4e5f6][1001][c.e.order.OrderService] 주문 생성 완료 orderId=123
[2026-01-01 09:00:01.456][ERROR][a1b2c3d4e5f6][1001][c.e.global.GlobalExceptionHandler] 주문 생성 실패 orderId=123
```

| 항목 | 내용 | Logback 패턴 |
| --- | --- | --- |
| 시간 | 서버 표준시(`Asia/Seoul`) 기준 `yyyy-MM-dd HH:mm:ss.SSS` | `%d{yyyy-MM-dd HH:mm:ss.SSS}` |
| 레벨 | `ERROR` / `WARN` / `INFO` / `DEBUG` | `%-5level` |
| traceId | 요청 단위 추적 ID. MDC 키 `traceId` | `%X{traceId:--}` |
| userId | 인증된 사용자 ID. MDC 키 `userId`. 비인증 요청은 `-` | `%X{userId:--}` |
| logger | 로거 이름 | `%logger{36}` |
| 메시지 | SLF4J `{}` 파라미터 바인딩으로 채운 메시지 | `%msg` |

- `traceId`는 요청 필터(예: `OncePerRequestFilter`)에서 정한다. 요청 헤더 `X-Trace-Id`가 있으면 형식(영문·숫자·하이픈, 길이 제한)을 검증해 사용하고, 없으면 서버에서 생성한다.
- `userId`는 인증 정보가 확정된 지점에서 MDC에 넣는다. 비인증 요청은 값을 넣지 않아 `-`로 표시되게 한다.
- 요청 필터는 `finally`에서 반드시 `MDC.clear()`로 값을 비운다. 스레드 풀에 MDC 값이 남는 것을 막기 위함이다.
- 비동기 처리·별도 스레드로 넘길 때는 MDC 값을 복사해 전달한다.
- 예외가 있으면 메시지 뒤에 스택트레이스를 붙인다(패턴 끝 `%ex`). 스택트레이스는 서버 로그에만 남기고 응답에 넣지 않는다.

## 민감정보 마스킹 대상

| 구분 | 대상 필드·헤더 예시 | 마스킹 예시 |
| --- | --- | --- |
| 비밀번호 | `password`, `passwordConfirm`, `newPassword`, `pwd` | `****` (전체 마스킹) |
| 토큰·키 | `token`, `accessToken`, `refreshToken`, `apiKey`, `secretKey` | `****` (전체 마스킹) |
| 인증·세션 헤더 | `Authorization`, `Proxy-Authorization`, `Cookie`, `Set-Cookie` | `****` (접두어 `Bearer` 등도 남기지 않음) |
| 주민등록번호 | `residentNumber`, `residentNo`, `ssn` | `900101-*******` (앞 6자리만) |
| 카드번호 | `cardNumber`, `cardNo` | `1234-****-****-5678` (앞·뒤 4자리만) |
| 계좌번호 | `accountNumber`, `accountNo` | `110-***-****-5678` (뒤 4자리만) |
| 전화번호 | `phone`, `mobile`, `tel`, `phoneNumber` | `010-****-1222` (가운데 마스킹) |
| 이메일 | `email` | `ab***@example.com` (아이디 앞 2자리만) |

- 요청·응답 DTO나 `HttpServletRequest`를 통째로 `toString()`·`log.info("{}", dto)`로 찍지 않는다. 필요한 키만 `key=value`로 골라 남긴다.
- 헤더·쿼리스트링·본문을 로그로 남기는 공통 필터를 둘 때는 위 표의 키를 마스킹한 뒤 남긴다.
- 마스킹은 로그와 에러 응답 모두에 적용한다. 예외 메시지·SQL 파라미터 값이 그대로 드러나지 않게 한다.
- 마스킹 처리는 Service·공통 로깅 처리 클래스에서 명시적 함수로 호출한다. 어노테이션 뒤에 숨기지 않는다(`docs/architecture.md`의 `어노테이션 절제 규칙`).
- 실제 비밀번호·토큰·키 값은 테스트 코드·문서·주석에도 쓰지 않고 placeholder만 사용한다.

## 공통 에러 응답 JSON 구조

모든 API 오류 응답은 아래 구조 하나로 통일한다.

```json
{
  "code": "VALIDATION_ERROR",
  "message": "입력값을 확인해 주세요.",
  "traceId": "a1b2c3d4e5f6",
  "timestamp": "2026-01-01T09:00:00.123+09:00",
  "errors": [
    {
      "field": "orderAmount",
      "reason": "0 이상이어야 합니다."
    }
  ]
}
```

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `code` | string | 업무 오류 코드. 대문자 `SNAKE_CASE` (예: `VALIDATION_ERROR`, `ORDER_NOT_FOUND`) |
| `message` | string | 사용자에게 보여 줄 수 있는 오류 메시지. 운영(`prod`)에서는 내부 예외 문구를 넣지 않는다 |
| `traceId` | string | 해당 요청 로그의 `traceId`와 같은 값(문의·장애 추적용) |
| `timestamp` | string | 응답 생성 시각. ISO-8601 오프셋 포함(`Asia/Seoul`) |
| `errors` | array | 필드 단위 검증 오류 목록. 없으면 빈 배열 `[]` |
| `errors[].field` | string | 요청 필드명(`camelCase`) |
| `errors[].reason` | string | 해당 필드가 실패한 이유 |

HTTP 상태 코드와 `code` 기본 매핑:

| HTTP 상태 | `code` 예시 | 사용 시점 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_REQUEST` | 요청 값 검증 실패, 형식 오류 |
| 401 | `UNAUTHORIZED` | 인증 없음·토큰 만료 |
| 403 | `FORBIDDEN` | 인증됐지만 권한 없음 |
| 404 | `NOT_FOUND` | 대상 데이터 없음 |
| 409 | `CONFLICT` | 중복·상태 충돌 |
| 500 | `INTERNAL_ERROR` | 처리되지 않은 서버 오류. 운영에서는 고정 문구만 반환 |

- 에러 응답은 `@RestControllerAdvice` 전역 예외 처리 한 곳에서 만든다. Controller·Service마다 응답 형식을 따로 만들지 않는다.
- `traceId`·`timestamp`는 전역 예외 처리에서 MDC의 `traceId`와 현재 시각으로 채운다.
- `errors[]`의 `reason`에는 검증 어노테이션·검증 함수의 메시지만 쓰고, 예외 클래스명·SQL·스택트레이스는 넣지 않는다.

## 운영 이관 체크포인트

- [ ] `System.out.println`, `System.err.println`, `printStackTrace()`를 쓰지 않는다. SLF4J `Logger`만 사용한다.
- [ ] 로그는 `log.info("주문 생성 완료 orderId={}", orderId)`처럼 SLF4J `{}` 파라미터 바인딩으로 남긴다. 문자열 연결(`+`)이나 `String.format`으로 로그 문자열을 만들지 않는다.
- [ ] 예외 스택트레이스는 서버 로그에만 남기고, 운영(`prod`) 응답의 `message`·`errors`에 예외 클래스·SQL·스택트레이스를 노출하지 않는다.
- [ ] SQL 로그·MyBatis 상세 로그·Swagger/OpenAPI는 운영(`prod`)에서 끈다.
- [ ] 요청·응답 본문 전체와 위 표의 민감정보는 로그에 남기지 않거나 마스킹한다.
- [ ] 모든 요청 로그에 `traceId`·`userId`가 남아 장애 요청을 추적할 수 있다.
- [ ] 로그 파일은 일별·용량 기준 롤링과 보관 기간을 두어 디스크를 가득 채우지 않는다(`logback-spring.xml`).
- [ ] `ERROR` 로그는 검색·알림이 가능한 고정된 메시지 형태로 남긴다.
- [ ] 같은 오류를 여러 계층에서 중복 기록하지 않는다.
