FROM --platform=linux/amd64 node:26-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

WORKDIR /app

RUN npm install -g corepack@latest
RUN corepack enable

# By copying only the package.json and package-lock.json here, we ensure that the following `-deps` steps are independent of the source code.
# Therefore, the `-deps` steps will be skipped if only the source code changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack install

FROM --platform=linux/amd64 base AS build-deps
RUN pnpm install --frozen-lockfile

FROM --platform=linux/amd64 build-deps AS build
ARG DOMAIN
ARG ALLOWED_DOMAINS
COPY . .
RUN DOMAIN="$DOMAIN" ALLOWED_DOMAINS="$ALLOWED_DOMAINS" pnpm build \
	&& pnpm deploy --filter . --prod /app/prod

FROM --platform=linux/amd64 gcr.io/distroless/nodejs26-debian13@sha256:8a1239acd648b2617d9efeef678e01ab92374afb0996f80458d2ed9175d2dedf AS runtime

WORKDIR /app

COPY --from=build /app/prod/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/migrations ./migrations

ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321
CMD ["./dist/server/entry.mjs"]
