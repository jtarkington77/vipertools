export interface TplOpts {
  multiStage: boolean
  nonRoot: boolean
  healthcheck: boolean
}

const NON_ROOT = 'RUN addgroup -S app && adduser -S app -G app\nUSER app';

function build(stack: string, o: TplOpts): string {
  const hc = (cmd: string) => (o.healthcheck ? `\nHEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD ${cmd} || exit 1\n` : '');

  switch (stack) {
    case 'Node.js':
      return o.multiStage
        ? `# syntax=docker/dockerfile:1
# --- build stage ---
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- runtime stage ---
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 3000${hc('wget -qO- http://localhost:3000/ || exit 1')}
CMD ["node", "dist/index.js"]
`
        : `FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 3000${hc('wget -qO- http://localhost:3000/ || exit 1')}
CMD ["node", "index.js"]
`;
    case 'Python':
      return `FROM python:3.12-slim${o.multiStage ? ' AS build' : ''}
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
COPY requirements.txt .
RUN pip install --prefix=/install -r requirements.txt
COPY . .
${o.multiStage
  ? `
FROM python:3.12-slim
WORKDIR /app
COPY --from=build /install /usr/local
COPY --from=build /app /app
`
  : ''}${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 8000${hc('python -c "import urllib.request;urllib.request.urlopen(\'http://localhost:8000/\')"')}
CMD ["python", "-m", "app"]
`;
    case 'Go':
      return `# --- build stage ---
FROM golang:1.22-alpine AS build
WORKDIR /src
COPY go.* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /app ./...

# --- runtime stage ---
FROM ${o.nonRoot ? 'gcr.io/distroless/static:nonroot' : 'alpine:3.20'}
COPY --from=build /app /app
EXPOSE 8080${hc('[ "$(wget -qO- http://localhost:8080/healthz)" ] || exit 1')}
ENTRYPOINT ["/app"]
`;
    case 'Rust':
      return `# --- build stage ---
FROM rust:1.78-slim AS build
WORKDIR /src
COPY . .
RUN cargo build --release

# --- runtime stage ---
FROM debian:bookworm-slim
COPY --from=build /src/target/release/app /usr/local/bin/app
${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 8080${hc('curl -fsS http://localhost:8080/ || exit 1')}
CMD ["app"]
`;
    case 'Java':
      return `# --- build stage ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY . .
RUN mvn -q -DskipTests package

# --- runtime stage ---
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /src/target/*.jar app.jar
${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 8080${hc('wget -qO- http://localhost:8080/actuator/health || exit 1')}
ENTRYPOINT ["java", "-jar", "app.jar"]
`;
    case 'PHP':
      return `FROM php:8.3-fpm-alpine
WORKDIR /var/www/html
RUN docker-php-ext-install pdo pdo_mysql opcache
COPY . .
${o.nonRoot ? 'USER www-data\n' : ''}EXPOSE 9000${hc('php-fpm-healthcheck || exit 1')}
CMD ["php-fpm"]
`;
    case 'Ruby':
      return `FROM ruby:3.3-alpine
WORKDIR /app
COPY Gemfile* ./
RUN bundle install --without development test
COPY . .
${o.nonRoot ? `${NON_ROOT}\n` : ''}EXPOSE 3000${hc('wget -qO- http://localhost:3000/ || exit 1')}
CMD ["ruby", "app.rb"]
`;
    case 'Static/Nginx':
      return o.multiStage
        ? `# --- build stage ---
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- runtime stage ---
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80${hc('wget -qO- http://localhost/ || exit 1')}
CMD ["nginx", "-g", "daemon off;"]
`
        : `FROM nginx:1.27-alpine
COPY ./site /usr/share/nginx/html
EXPOSE 80${hc('wget -qO- http://localhost/ || exit 1')}
CMD ["nginx", "-g", "daemon off;"]
`;
  }
  return '';
}

const IGNORE: Record<string, string> = {
  'Node.js': 'node_modules\nnpm-debug.log\ndist\n.env\n.git\n.gitignore\nDockerfile\n.dockerignore\ncoverage\n',
  'Python': '__pycache__\n*.pyc\n.venv\nvenv\n.env\n.git\nDockerfile\n.dockerignore\n.pytest_cache\n',
  'Go': 'bin\n*.test\n.env\n.git\nDockerfile\n.dockerignore\nvendor\n',
  'Rust': 'target\n.env\n.git\nDockerfile\n.dockerignore\n',
  'Java': 'target\n*.class\n.env\n.git\nDockerfile\n.dockerignore\n.idea\n',
  'PHP': 'vendor\n.env\n.git\nDockerfile\n.dockerignore\nstorage/logs\n',
  'Ruby': '.bundle\nlog\ntmp\n.env\n.git\nDockerfile\n.dockerignore\n',
  'Static/Nginx': 'node_modules\ndist\n.git\nDockerfile\n.dockerignore\n.env\n',
};

export function generateDockerfile(stack: string, opts: TplOpts) {
  return { dockerfile: build(stack, opts), dockerignore: IGNORE[stack] ?? '.git\nDockerfile\n.dockerignore\n.env\n' };
}

export const STACKS = ['Node.js', 'Python', 'Go', 'Rust', 'Java', 'PHP', 'Ruby', 'Static/Nginx'];
