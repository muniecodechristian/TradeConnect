// Requires a Linux Jenkins agent with Node.js 20, npm, Docker, and Docker Compose v2.
pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
    timestamps()
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Node.js CI') {
      parallel {
        stage('Backend') {
          steps {
            dir('backend') {
              sh 'node --version'
              sh 'npm ci'
              sh 'npx tsc --noEmit' 
              sh 'npm run build'
            }
          }
        }

        stage('Frontend') {
          steps {
            dir('frontend') {
              sh 'node --version'
              sh 'npm ci'
              sh 'npm run build'
            }
          }
        }
      }
    }

    stage('Docker validation') {
      environment {
        CLERK_SECRET_KEY = 'sk_test_ci_only'
        CLERK_PUBLISHABLE_KEY = 'pk_test_ci_only'
        WEBHOOK_ENCRYPTION_KEY = 'ci-only-webhook-key'
        FRONTEND_URL = 'http://localhost:5173'
        VITE_CLERK_PUBLISHABLE_KEY = 'pk_test_ci_only'
      }
      steps {
        sh 'docker compose config'
        sh 'docker build -f backend/Dockerfile -t tradeconnect-backend:ci-test backend'
        sh 'docker build -f frontend/Dockerfile -t tradeconnect-frontend:ci-test frontend'
      }
    }
  }
}
