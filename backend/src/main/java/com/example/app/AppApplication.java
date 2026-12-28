package com.example.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 애플리케이션을 Spring Boot로 시작하는 진입점이다.
 * 데이터베이스와 독립적으로 HTTP API만 초기화한다.
 */
@SpringBootApplication
public class AppApplication {

    /**
     * Spring 애플리케이션 컨텍스트를 생성하고 실행한다.
     * 전달된 실행 인자를 그대로 SpringApplication에 넘긴다.
     * 입력은 서버 구동 옵션이며 반환값은 없다.
     */
    public static void main(String[] args) {
        SpringApplication.run(AppApplication.class, args);
    }
}
