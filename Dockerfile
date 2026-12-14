FROM node:26-bookworm-slim AS test
WORKDIR /app
ENV CI=true
COPY package*.json ./
RUN npm ci
RUN npm exec -- playwright install --with-deps chromium --only-shell
COPY . .
ARG TEST_RUN_ID
RUN npm test -- --watch=false --runner-args=--maxWorkers=2

FROM node:26-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build --omit=dev


FROM nginx:stable AS production

COPY --from=build /app/dist/vinojcic-com/browser/ /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
ENV SPRING_MAIL_PASSWORD=${SPRING_MAIL_PASSWORD}
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
