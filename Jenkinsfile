pipeline {
  agent any

  options {
    skipDefaultCheckout()
    disableConcurrentBuilds()
  }

  environment {
    IMAGE_NAME = 'vinojcic-com-img'
    CONTAINER_NAME = 'vinojcic-com'
    VERSION = "1.1.${env.BUILD_NUMBER}"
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

    stage('Build') {
      steps {
        sh '''
          version_file=src/environments/environment.prod.ts
          original="$(mktemp)"
          cp "$version_file" "$original"
          trap 'cp "$original" "$version_file"; rm -f "$original"' EXIT

          sed -i "s/version: .*/version: 'v${VERSION}',/" "$version_file"
          docker build --build-arg PROFILE=prod -t "$IMAGE_NAME:$TAG" .
        '''
      }
    }

    stage('Deploy') {
      steps {
        sh '''
          existing="$(docker container ls -aq --filter "name=^/${CONTAINER_NAME}$")"
          if [ -n "$existing" ]; then
            docker rm -f "$CONTAINER_NAME"
          fi

          docker run -d \\
            --name "$CONTAINER_NAME" \\
            --restart unless-stopped \\
            -p 8082:80 \\
            "$IMAGE_NAME:$TAG"
        '''
      }
    }
  }

  post {
    success {
      echo "Deployed ${env.IMAGE_NAME}:${env.TAG} as ${env.CONTAINER_NAME}"
    }
    failure {
      echo 'Build or deploy failed'
    }
  }
}
