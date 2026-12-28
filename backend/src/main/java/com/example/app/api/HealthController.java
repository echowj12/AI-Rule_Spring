package com.example.app.api;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 애플리케이션의 기본 헬스 상태를 확인하는 HTTP 컨트롤러이다.
 * 외부 데이터베이스에 의존하지 않고 애플리케이션 프로세스 상태만 반환한다.
 */
@RestController
@RequestMapping("/api/v1")
public class HealthController {

    /**
     * 헬스 체크 요청을 처리하고 정상 상태를 반환한다.
     * 별도 입력을 받지 않으며 상태와 애플리케이션 식별자를 담은 응답을 제공한다.
     * 항상 HTTP 200 상태를 반환한다.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        Map<String, String> response = new LinkedHashMap<>();
        response.put("status", "UP");
        response.put("application", "app");
        return ResponseEntity.ok(response);
    }
}
