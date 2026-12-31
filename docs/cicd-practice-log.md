# CI/CD 실습 기록 — Ingress + ArgoCD GitOps

- **저장소**: `echowj12/AI-Rule_Spring` (PUBLIC) — `practice/cicd` 브랜치 (`main`은 건드리지 않는다)
- **기간**: 2026-12-28 (로컬 K8s + Jenkins) → 2026-12-31 (Ingress + ArgoCD GitOps)
- **환경**: 노트북 로컬 Docker Desktop Kubernetes, Jenkins `localhost:8081`, ArgoCD `https://localhost:8082`
- **읽는 용도**: 회사 인터넷 VDI에서 `git pull` 후 텍스트로 실습 내용을 복기·분석하기 위한 기록

역할 꼬리표: **`[K8s]`** = 쿠버네티스(플랫폼·인프라) 담당, **`[DevOps]`** = CI/CD·GitOps 담당, **`[개발 PM]`** = 개발 PM/AA·PL(앱 스펙 정리와 발주, 배포 확인)

---

## 1. 실습 개요

| 날짜 | 한 일 | 결과 |
| --- | --- | --- |
| 2026-12-28 | 로컬 K8s에 Spring Boot `/api/v1/health` 올리기(Deployment `replicas: 2`, Service `NodePort 30080`), `jenkins/jenkins:lts` 구성, `spring_cicd_final` 파이프라인 연결 | Jenkins **`#8` 성공** (5단계 전 구간, 22초) |
| 2026-12-31 | `ingress-nginx` v1.15.1 설치 → `backend-ingress.yaml` 연결 → ArgoCD v3.6.7 설치·앱 연결 → `DIFF`로 드리프트 확인 → `SYNC` → Git `replicas: 2 → 3` 스케일 | ArgoCD **`Healthy` + `Synced`**, 파드 3개 |

- 12-28 `#8`에서 고친 것: `ansiColor` 플러그인 제거, DooD 소켓 마운트, 호스트 볼륨 충돌(`--volumes-from local-jenkins`), `docker.sock` 권한, Groovy 이스케이프·`kubectl patch` JSON 따옴표.
- 12-31의 목표는 **Ingress 정문 달기 `[K8s]`** 와 **ArgoCD GitOps 연결 `[DevOps]`**, 그리고 **Git 숫자만 바꿔 서버가 늘어나는 것 확인 `[DevOps + 개발 PM]`**.

---

## 2. 전체 구조

```text
[소스·장부 Git]          [CI: 빌드·이미지]            [클러스터]
Git (practice/cicd) ─▶ Jenkins (5단계) ─▶ Docker ─▶ K8s Deployment/Service ─▶ Ingress ─▶ 사용자 요청
        ▲                                                      ▲
        │  감시(REFRESH, 최대 3분 주기)                           │  동기화(SYNC)
        └──────────────────── ArgoCD (GitOps, Pull) ───────────┘
```

| 단계 | 하는 일 | 주 담당 | 이번 실습에서 |
| --- | --- | --- | --- |
| Git | 소스와 배포 장부(매니페스트) 보관 | `[DevOps]` (브랜치·권한) | `practice/cicd` |
| Jenkins | Checkout → Build → Test → Docker Build → Deploy | `[DevOps]`가 파이프라인 작성, `[개발 PM]`이 배포 정책·승인선 결정 | `Jenkinsfile` 5단계 |
| Docker | 이미지 태그 생성(`<빌드번호>-<커밋7자>`, `:test`, `:latest`) | `[DevOps]` | `ai-rule-spring-backend:test` |
| K8s | Deployment(파드 수·이미지·포트·프로브) / Service(내부 주소) | `[개발 PM]`이 앱 스펙, `[DevOps]`/`[K8s]`가 반영 | `replicas` 2 → 3 |
| Ingress | 클러스터 정문(L7) — 경로 `/api` → Service:8080 | `[K8s]` (도메인·TLS·방화벽) | `http://localhost/api/v1/health` |
| ArgoCD | Git 장부와 클러스터 상태를 비교, 같으면 Synced·다르면 OutOfSync | `[DevOps]` | `Healthy` + `Synced` |

- Jenkins는 클러스터에 직접 `kubectl apply` 하지 않고(`k8s` 모드 예외), `argocd` 모드에서는 **Git의 `image:` 태그만 고쳐 push** 해서 ArgoCD가 Pull하게 한다. 권한 분리·`git revert` 감사·드리프트 방지가 이유다.
- ArgoCD는 기본적으로 **Manual 동기화**가 기본값이다. `REFRESH`(또는 3분 주기)로 `OutOfSync`를 감지하면 사람이 `DIFF`를 먼저 보고 `SYNC`를 누른다. `dev`는 `automated`(prune·selfHeal), `prod`는 Manual + 승인이 일반적이다.

---

## 3. `practice/cicd` 파일과 실무 담당

| 파일 | 내용(핵심 값) | 실무 작성·검토 |
| --- | --- | --- |
| `Jenkinsfile` | 5단계(Checkout·Build·Test·Docker Build·Deploy), `DEPLOY_MODE` 파라미터 `k8s`/`argocd`, `ARGOCD_APP_NAME`, `ARGOCD_GIT_BRANCH` | `[DevOps]`가 작성·유지. `[개발 PM]`은 단계·승인 정책(prod 게이트)을 합의 |
| `k8s/backend-deployment.yaml` | `replicas: 3`, `image: ai-rule-spring-backend:test`, `imagePullPolicy: Never`(로컬), `name: http`/`containerPort: 8080`, `SPRING_PROFILES_ACTIVE=k8s`, `readinessProbe`·`livenessProbe`(`/api/v1/health`) | `[개발 PM]`(앱 포트·헬스 경로·환경변수·리소스 기준) + `[DevOps]`(템플릿·프로브·롤링 전략) 공동 |
| `k8s/backend-service.yaml` | `type: NodePort`, `port: 8080 → targetPort: 8080`, `nodePort: 30080`, `name: http` | 초안은 개발이 함께 넘기기도 하지만 최종 반영은 `[DevOps]`/`[K8s]` |
| `k8s/backend-ingress.yaml` | `ingressClassName: nginx`, `path: /api`, `pathType: Prefix`, backend `ai-rule-spring-backend:8080` | `[K8s]`(도메인·TLS 인증서·방화벽·라우팅). `[개발 PM]`은 경로·서비스명·포트를 전달 |
| `argocd/application.yaml` | `metadata.name: ai-rule-spring-backend`, namespace `argocd`, `repoURL`·`targetRevision: practice/cicd`·`path: k8s`, destination `default`, `syncPolicy`는 주석으로 Manual 기본 | `[DevOps]`가 클러스터에 한 번 등록. `[개발 PM]`은 `DIFF` 확인 후 `SYNC` 승인 |

> 실습 당일 ArgoCD 웹 UI로 앱을 만들 때 이름을 `ai-rule-spirng-backend`로 잘못 입력했다. 동작에는 문제가 없었고, Git에 남기는 `argocd/application.yaml`에서는 `ai-rule-spring-backend`로 표준화했다.

---

## 4. 2026-12-31 사용한 명령어

### 4-1. Ingress 컨트롤러 `[K8s]`

```bash
# 설치 (클러스터에 1번 — 실무에서는 K8s 담당자)
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.15.1/deploy/static/provider/cloud/deploy.yaml

# 확인
kubectl get pods -n ingress-nginx
```

- `ingress-nginx-controller-…` 가 `1/1 Running`, `admission-create/patch` 는 `Completed`면 정상.
- 규칙표 적용·확인:
  ```bash
  kubectl apply -f k8s/backend-ingress.yaml
  kubectl get ingress
  curl http://localhost/api/v1/health
  ```

### 4-2. ArgoCD 설치·접속 `[DevOps]`

```bash
kubectl create namespace argocd

# stable 매니페스트 — CRD 크기 제한 때문에 server-side apply 필수
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml --server-side --force-conflicts

kubectl get pods -n argocd
```

- 8081은 Jenkins가 쓰므로 ArgoCD는 8082로 포트 포워딩한다.
  ```bash
  kubectl port-forward svc/argocd-server -n argocd 8082:443
  ```
- 브라우저: **`https://localhost:8082`** (크롬, 자체 서명 인증서 경고는 `고급 → 계속 진행`), 로그인 ID `admin`.
- 초기 비밀번호는 아래 명령 출력값을 터미널에서만 보고 입력한다. **출력값은 저장소·문서에 남기지 않는다.**
  ```bash
  kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo
  ```

### 4-3. GitOps 스케일 확인 `[DevOps + 개발 PM]`

```bash
# k8s/backend-deployment.yaml 의 replicas: 2 -> 3 수정 후
git add k8s/backend-deployment.yaml
git commit -m "scale replicas to 3"
git push
```

- ArgoCD 화면 `REFRESH` → `OutOfSync` 확인 → `DIFF` 검토 → `SYNC` → `SYNCHRONIZE` → `kubectl get pods` 로 파드 3개 확인.
- 12-31 실습에서는 ArgoCD 앱의 Sync Policy가 `Manual`이었기 때문에 `REFRESH`가 `OutOfSync`까지만 감지하고, 사람이 `SYNC`를 눌러 3개로 늘었다.

---

## 5. 트러블슈팅 5건 (2026-12-31)

### ① `backend-ingress.yaml` — `spec:` 들여쓰기 오류

- **증상**: `kubectl apply` 전에 YAML 검토에서 발견. 5번 줄 `spec:` 이 `metadata:` 아래 2칸으로 들어가 있었다.
- **원인**: YAML은 스페이스 2칸으로 부모·자식을 구분한다. `metadata`의 자식으로 들어가면 스키마에 맞지 않는다.
- **해결**: `spec:` 앞의 공백 2칸만 지워 맨 앞(0칸)으로 맞춤. 6~16번 줄은 그대로.
- **담당**: `[K8s]` / YAML 기본기.

### ② `curl http://localhost/api/v1/health` → `503 Service Temporarily Unavailable` (nginx)

- **증상**: Ingress 적용 직후 nginx가 `503` 응답.
- **진단**: `kubectl get ep` 결과 `ai-rule-spring-backend  <none>` — Service가 파드를 못 찾고 있었다. 라벨은 `app=ai-rule-spring-backend`로 일치.
- **원인**: Service의 `targetPort: http`(이름)인데 실행 중인 파드의 `ports:` 에 `name: http` 가 없었다(자세한 뿌리는 ⑤의 드리프트).
- **임시 해결**: `k8s/backend-service.yaml` 의 `targetPort: http` → `targetPort: 8080` 으로 변경 후 `kubectl apply -f k8s/backend-service.yaml`. `kubectl get ep` 에 파드 IP 2개(`…:8080`)가 붙고 `curl` 이 정상 응답.
- **실무 메모**: `503` 이면 `[K8s]`가 제일 먼저 `kubectl get ep` 를 본다. Service `targetPort`(이름 vs 숫자)와 Deployment `ports`·`name` 을 서로 맞춰야 한다.
- **담당**: `[K8s]` 1순위 장애 진단. `[개발 PM]`은 Service 담당자와 포트 표기 방식을 맞춘다.

### ③ ArgoCD 설치 — `CustomResourceDefinition "applicationsets.argoproj.io" is invalid: metadata.annotations: Too long: may not be more than 262144 bytes`

- **증상**: `kubectl apply -n argocd -f .../install.yaml` 실패.
- **원인**: 클라이언트 사이드 `apply` 가 변경 기록(annotation)을 붙이는데, `applicationsets` CRD 가 커서 256KB 제한을 넘는다(ArgoCD 설치 단골 에러).
- **해결**: 같은 명령 끝에 `--server-side --force-conflicts` 를 붙여 재실행. 이후 `kubectl get pods -n argocd` 에서 7개 파드가 모두 `1/1 Running`.
- **담당**: `[DevOps]`.

### ④ Safari에서 `https://localhost:8082` 연결 실패

- **증상**: 터미널 `port-forward` 는 정상(Forwarding from 127.0.0.1:8082)인데 Safari가 연결 자체를 막음.
- **원인**: ArgoCD 자체 서명 인증서를 Safari가 차단.
- **해결**: 크롬에서 `https://localhost:8082` 접속 → `고급 → 계속 진행`.
- **담당**: 로컬 테스트 환경 팁.

### ⑤ ArgoCD `OutOfSync` → `DIFF` 에서 발견된 드리프트 (②의 근본 원인)

- **증상**: ArgoCD 앱을 만들자 `Healthy` · `OutOfSync`.
- **진단**: `DIFF` 확인 결과 Service·Ingress는 Git과 동일(ArgoCD 추적 라벨만 추가). Deployment는 이미지(`ai-rule-spring-backend:test`)·`replicas: 2` 는 같았고, 실제 클러스터에 아래 3개가 빠져 있었다.
  1. `SPRING_PROFILES_ACTIVE=k8s`
  2. `livenessProbe` / `readinessProbe`
  3. `ports: containerPort: 8080, name: http` ← **②의 `503`이 난 진짜 원인**
- **원인**: 12-28 운영 중이던 클러스터가 옛 상태(드리프트)라 Git 장부와 달랐다.
- **해결**: `SYNC` 로 Git 기준 상태로 맞춤 → `Healthy` + `Synced`.
- **담당**: `[DevOps + 개발 PM]`. 실무에서도 `SYNC` 전에 `DIFF`부터 본다(이미지 태그가 다르면 엉뚱한 버전으로 바뀔 수 있음).

---

## 6. 2026-12-31 검증 결과

- **커밋**
  - `b3c9a2c` — `add ingress and fix targetPort` (09:50 KST)
  - `c3c5803` — `scale replicas to 3` (10:02 KST)
- **ArgoCD**: `Healthy` + `Synced` — 동기화 시각 `2026-12-31 10:03:32 GMT+0900`, `Synced to practice/cicd (c3c5803) · scale replicas to 3`, 화면 연결 `외부 → Ingress → Service → Pod 3개`.
- **K8s**: `kubectl get pods` 파드 3개 `Running`.
- **Ingress**: `http://localhost/api/v1/health` → `{"status":"UP","application":"app"}` (포트 번호 없이 80 경유).
- **ArgoCD 버전**: v3.6.7 (stable 매니페스트 설치 시점).

---

## 7. 롤백

- 스케일 변경만 되돌릴 때:
  ```bash
  git revert c3c5803
  git push
  ```
  또는 `k8s/backend-deployment.yaml` 의 `replicas` 를 `2` 로 수정해 push → ArgoCD `REFRESH` → `DIFF` 확인 → `SYNC`.
- Manual 정책이므로 Git만 고치면 자동 적용되지 않는다. `REFRESH` 후 `SYNC`를 눌러야 클러스터에 반영된다.

---

## 8. 보안 메모

- 이 저장소는 **PUBLIC** 이다. 비밀번호·토큰·키·회사 내부 정보·개인정보를 커밋하지 않는다.
  - ArgoCD 초기 비밀번호는 명령 출력에서만 보고 기록하지 않는다.
  - `.env`, 인증서(`*.pem`, `*.key`), 빌드 산출물(`backend/target/`, `frontend/node_modules/`)은 `.gitignore` 로 제외되어 있다.
- ArgoCD는 PUBLIC 저장소라 별도 자격 증명 없이 Git을 읽었다. 준비되면 저장소를 **PRIVATE** 으로 전환하고, 그때 ArgoCD `Settings → Repositories` 에 자격 증명을 등록해야 한다.
- `main` 브랜치는 수정하지 않았고, `practice/cicd` 브랜치에만 실습 파일·기록을 둔다.
