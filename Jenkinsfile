pipeline {
    // Jenkinsfile의 공통 실행 환경과 빌드 산출물 정보를 한 곳에서 관리한다.
    // Docker 및 Kubernetes 도구가 설치된 에이전트에서 실행하는 것을 전제로 한다.
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    parameters {
        choice(name: 'DEPLOY_MODE', choices: ['k8s', 'argocd'], description: '배포 방식 선택: 직접 Kubernetes 적용 또는 ArgoCD 매니페스트 태그 갱신')
        string(name: 'IMAGE_REPOSITORY', defaultValue: 'ai-rule-spring-backend', description: 'Docker 이미지 저장소 또는 로컬 이미지 이름')
        string(name: 'KUBE_CONTEXT', defaultValue: 'docker-desktop', description: 'kubectl에 사용할 Kubernetes 컨텍스트')
        string(name: 'ARGOCD_APP_NAME', defaultValue: 'ai-rule-spring-backend', description: 'ArgoCD 애플리케이션 이름')
        string(name: 'ARGOCD_GIT_BRANCH', defaultValue: 'main', description: '매니페스트 태그를 갱신할 Git 브랜치')
    }

    environment {
        MAVEN_IMAGE = 'maven:3.9.12-eclipse-temurin-21'
        BACKEND_DIRECTORY = 'backend'
        DEPLOYMENT_FILE = 'k8s/backend-deployment.yaml'
        DEPLOYMENT_NAME = 'ai-rule-spring-backend'
        JENKINS_CONTAINER = 'local-jenkins'
        IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT?.take(7) ?: 'local'}"
    }

    stages {
        // 현재 Jenkins 작업의 소스와 Git 커밋 정보를 가져온다.
        // 다음 빌드 단계에서 사용할 체크아웃 상태와 배포 이미지 태그를 준비한다.
        stage('1. Checkout') {
            steps {
                checkout scm
                script {
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.GIT_COMMIT?.take(7) ?: 'local'}"
                    env.FULL_IMAGE_NAME = "${params.IMAGE_REPOSITORY}:${env.IMAGE_TAG}"
                }
            }
        }

        // Maven 빌드 이미지를 사용해 백엔드 소스와 의존성을 컴파일한다.
        // 로컬 Maven 환경에 의존하지 않고 Docker 안에서 빌드 결과를 확인한다.
        stage('2. Build') {
            steps {
                sh '''
                    docker run --rm \
                        --volumes-from "$JENKINS_CONTAINER" \
                        -w "$WORKSPACE" \
                        "$MAVEN_IMAGE" \
                        mvn -f backend/pom.xml -B clean compile
                '''
            }
        }

        // 백엔드 테스트를 Maven 빌드 이미지에서 실행한다.
        // 테스트가 실패하면 패키징과 배포 단계가 실행되지 않도록 중단한다.
        stage('3. Test') {
            steps {
                sh '''
                    docker run --rm \
                        --volumes-from "$JENKINS_CONTAINER" \
                        -w "$WORKSPACE" \
                        "$MAVEN_IMAGE" \
                        mvn -f backend/pom.xml -B test
                '''
            }
        }

        // 백엔드 Docker 이미지를 빌드하고 빌드 번호 기반 태그를 적용한다.
        // 배포 단계는 이 고유 태그를 사용해 어떤 커밋이 배포됐는지 추적한다.
        stage('4. Docker Build') {
            steps {
                sh '''
                    docker build \
                        --tag "$FULL_IMAGE_NAME" \
                        --tag "$IMAGE_REPOSITORY:test" \
                        --tag "$IMAGE_REPOSITORY:latest" \
                        "$BACKEND_DIRECTORY"
                '''
            }
        }

        // 선택한 배포 방식으로 Kubernetes 매니페스트의 이미지 태그를 반영한다.
        // k8s는 직접 kubectl을 적용하고, argocd는 Git의 매니페스트를 갱신해 ArgoCD 동기화를 유도한다.
        stage('5. Deploy') {
            steps {
                script {
                    if (params.DEPLOY_MODE == 'k8s') {
                        sh '''
                            cp /var/jenkins_home/.kube/config /tmp/kubeconfig
                            API_PORT=$(sed -n 's|.*server: https://127\.0\.0\.1:\([0-9]*\).*|\1|p' /tmp/kubeconfig | head -n 1)
                            sed -i "s|https://127\.0\.0\.1:[0-9]*|https://host.docker.internal:${API_PORT}|" /tmp/kubeconfig
                            sed -i '/certificate-authority-data:/d' /tmp/kubeconfig
                            sed -i '/server:/a\    insecure-skip-tls-verify: true' /tmp/kubeconfig

                            export KUBECONFIG=/tmp/kubeconfig
                            kubectl config use-context "$KUBE_CONTEXT"
                            kubectl set image "deployment/$DEPLOYMENT_NAME" \
                                backend="${IMAGE_REPOSITORY}:test"
                            kubectl patch "deployment/$DEPLOYMENT_NAME" \
                                --type merge \
                                --patch "{\"spec\":{\"template\":{\"spec\":{\"containers\":[{\"name\":\"backend\",\"image\":\"${IMAGE_REPOSITORY}:test\",\"imagePullPolicy\":\"Never\"}]}}}}"
                            kubectl rollout status "deployment/$DEPLOYMENT_NAME" --timeout=120s
                        '''
                    } else {
                        sh '''
                            awk -v image="$FULL_IMAGE_NAME" '
                                /^[[:space:]]*- name: backend[[:space:]]*$/ {
                                    in_backend_container = 1
                                }
                                in_backend_container && /^[[:space:]]*image:[[:space:]]*/ {
                                    match($0, /^[[:space:]]*/)
                                    indentation = substr($0, RSTART, RLENGTH)
                                    print indentation "image: " image
                                    in_backend_container = 0
                                    image_updated = 1
                                    next
                                }
                                { print }
                                END {
                                    if (!image_updated) {
                                        exit 1
                                    }
                                }
                            ' "$DEPLOYMENT_FILE" > "${DEPLOYMENT_FILE}.tmp"
                            mv "${DEPLOYMENT_FILE}.tmp" "$DEPLOYMENT_FILE"

                            git add "$DEPLOYMENT_FILE"
                            git diff --cached --exit-code --quiet && echo "매니페스트 변경 사항이 없습니다." || git diff --cached
                            if ! git diff --cached --quiet; then
                                git -c user.name='Jenkins' -c user.email='jenkins@localhost' \
                                    commit -m "chore: deploy $DEPLOYMENT_NAME ${IMAGE_TAG}"
                                git push origin "HEAD:$ARGOCD_GIT_BRANCH"
                            fi
                        '''
                        echo "ArgoCD 앱 ${params.ARGOCD_APP_NAME}에 배포할 매니페스트 태그를 갱신했습니다."
                    }
                }
            }
        }
    }

    post {
        // 파이프라인 성공 여부와 관계없이 빌드 상태와 사용한 이미지 태그를 출력한다.
        // 민감한 배포 설정은 기록하지 않고 소스 추적용 태그만 남긴다.
        success {
            echo "CI/CD 성공: ${env.FULL_IMAGE_NAME ?: '이미지 태그 미생성'}"
        }
        failure {
            echo '파이프라인 실패: 로그를 확인하고 실패한 단계부터 재실행하세요.'
        }
    }
}
