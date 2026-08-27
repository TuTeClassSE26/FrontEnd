pipeline {
    agent any

    options {
        skipDefaultCheckout(true)

        // VPS nhỏ: không cho nhiều build chạy đồng thời
        disableConcurrentBuilds()

        timeout(time: 20, unit: 'MINUTES')

        timestamps()

        buildDiscarder(
            logRotator(
                numToKeepStr: '20'
            )
        )
    }

    environment {
        APP_NAME = 'tuteclass-frontend'
    }

    stages {

        // =====================================
        // 1. CHECKOUT SOURCE CODE
        // =====================================

        stage('Checkout') {
            steps {

                deleteDir()

                script {

                    def scmVars = checkout scm

                    env.CURRENT_BRANCH = (
                        scmVars.GIT_BRANCH ?: 'unknown'
                    ).replaceFirst('^origin/', '')

                    env.GIT_COMMIT_SHORT = sh(
                        script: 'git rev-parse --short=12 HEAD',
                        returnStdout: true
                    ).trim()

                    env.CI_IMAGE =
                        "${env.APP_NAME}-ci:${env.GIT_COMMIT_SHORT}"

                    env.BUILD_IMAGE =
                        "${env.APP_NAME}:${env.GIT_COMMIT_SHORT}"
                }

                echo "Branch   : ${env.CURRENT_BRANCH}"
                echo "Commit   : ${env.GIT_COMMIT_SHORT}"
                echo "CI Image : ${env.CI_IMAGE}"
            }
        }


        // =====================================
        // 2. CHECK CI ENVIRONMENT
        // =====================================

        stage('Preflight') {
            steps {

                sh '''
                    set -eu

                    echo "======================================"
                    echo "Environment Check"
                    echo "======================================"

                    echo "User:"
                    whoami

                    echo ""

                    echo "Git:"
                    git --version

                    echo ""

                    echo "Docker:"
                    docker --version

                    echo ""

                    echo "Docker Engine:"
                    docker info > /dev/null

                    echo "Docker Engine accessible."
                '''
            }
        }


        // =====================================
        // 3. BUILD CI IMAGE
        // =====================================

        stage('Build CI Image') {
            steps {

                sh '''
                    set -eu

                    echo "======================================"
                    echo "Building Frontend CI Docker Image"
                    echo "======================================"

                    docker build \
                        --target ci \
                        --tag "${CI_IMAGE}" \
                        .
                '''
            }
        }


        // =====================================
        // 4. CODE QUALITY & LINT (OXLINT + TSC)
        // =====================================

        stage('Lint & Type-Check') {
            steps {

                sh '''
                    set -eu

                    echo "======================================"
                    echo "Running Oxlint & TypeScript Type Check"
                    echo "======================================"

                    docker run --rm \
                        "${CI_IMAGE}" \
                        sh -c "npm run lint && npx tsc -b --noEmit"
                '''
            }
        }


        // =====================================
        // 5. UNIT TEST (VITEST)
        // =====================================

        stage('Test') {
            steps {

                sh '''
                    set -eu

                    echo "======================================"
                    echo "Running Frontend Unit Tests"
                    echo "======================================"

                    docker run --rm \
                        "${CI_IMAGE}" \
                        npm test
                '''
            }
        }


        // =====================================
        // 6. BUILD PRODUCTION DOCKER IMAGE
        // =====================================

        stage('Build Production Image') {
            steps {

                sh '''
                    set -eu

                    echo "======================================"
                    echo "Building Production Frontend Docker Image"
                    echo "======================================"

                    docker build \
                        --target production \
                        --tag "${BUILD_IMAGE}" \
                        .

                    echo ""
                    echo "Frontend Image successfully built:"
                    echo "${BUILD_IMAGE}"
                '''
            }
        }
    }


    // =========================================
    // PIPELINE RESULT
    // =========================================

    post {

        success {

            echo "======================================"
            echo "FRONTEND CI SUCCESS"
            echo "======================================"

            echo "Branch : ${env.CURRENT_BRANCH}"
            echo "Commit : ${env.GIT_COMMIT_SHORT}"
            echo "Image  : ${env.BUILD_IMAGE}"
        }


        failure {

            echo "======================================"
            echo "FRONTEND CI FAILED"
            echo "======================================"

            echo "Check the failed stage and logs."
        }


        always {

            sh '''
                echo "Cleaning temporary Docker images..."

                if [ -n "${CI_IMAGE:-}" ]; then
                    docker image rm \
                        "${CI_IMAGE}" \
                        2>/dev/null || true
                fi

                if [ -n "${BUILD_IMAGE:-}" ]; then
                    docker image rm \
                        "${BUILD_IMAGE}" \
                        2>/dev/null || true
                fi
            '''
        }
    }
}
