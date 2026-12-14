pipeline {
  agent any

  options {
    skipDefaultCheckout()
    disableConcurrentBuilds()
  }

  parameters {
    booleanParam(name: 'DEPLOY', defaultValue: true, description: 'Deploy the built image to Docker')
    booleanParam(name: 'PULL_BASE_IMAGES', defaultValue: false, description: 'Pull updated Docker base images')
    string(name: 'VERSION_PREFIX', defaultValue: '1.1', trim: true, description: 'Frontend version as major.minor')
  }

  environment {
    IMAGE_NAME = "${env.VINO_WEB_IMAGE_NAME ?: 'vinojcic-com-img'}"
    CONTAINER_NAME = "${env.VINO_WEB_CONTAINER_NAME ?: 'vinojcic-com'}"
    HOST_PORT = "${env.VINO_WEB_HOST_PORT ?: '8082'}"
  }

  stages {
    stage('Fetch') {
      steps {
        script {
          def revision = checkout scm
          env.TAG = revision.GIT_COMMIT ?: env.BUILD_ID
        }
      }
    }

    stage('Test') {
      steps {
        sh '''
          set --
          if [ "${PULL_BASE_IMAGES:-false}" = true ]; then
            set -- --pull
          fi
          docker build "$@" --target test --build-arg "TEST_RUN_ID=$BUILD_TAG" .
        '''
      }
    }

    stage('Build') {
      steps {
        script {
          def prefix = params.VERSION_PREFIX != null ? params.VERSION_PREFIX : '1.1'
          if (!(prefix ==~ /[0-9]+\.[0-9]+/)) {
            error 'VERSION_PREFIX must use major.minor, for example 1.1'
          }
          env.VERSION = "${prefix}.${env.BUILD_NUMBER}"
        }
        sh '''
          version_file=src/environments/environment.prod.ts
          original="$(mktemp)"
          cp "$version_file" "$original"
          trap 'cp "$original" "$version_file"; rm -f "$original"' EXIT

          sed -i "s/version: .*/version: 'v${VERSION}',/" "$version_file"
          set --
          if [ "${PULL_BASE_IMAGES:-false}" = true ]; then
            set -- --pull
          fi
          docker build "$@" -t "$IMAGE_NAME:$TAG" .
        '''
      }
    }

    stage('Deploy') {
      when {
        expression { params.DEPLOY != false }
      }
      steps {
        sh '''
          if docker container inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
            docker rm -f "$CONTAINER_NAME"
          fi

          docker run -d \\
            --name "$CONTAINER_NAME" \\
            --restart unless-stopped \\
            -p "$HOST_PORT:80" \\
            "$IMAGE_NAME:$TAG"
        '''
      }
    }
  }

  post {
    success {
      script {
        if (params.DEPLOY != false) {
          echo "Deployed ${env.IMAGE_NAME}:${env.TAG} as ${env.CONTAINER_NAME}"
        } else {
          echo "Built ${env.IMAGE_NAME}:${env.TAG} without deploying"
        }
      }
    }
    failure {
      echo 'Test, build or deploy failed'
    }
  }
}
