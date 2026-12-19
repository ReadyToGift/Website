FROM --platform=linux/amd64 node:26-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS base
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

FROM --platform=linux/amd64 gcr.io/distroless/nodejs26-debian13@sha256:351a33934f885827006929ac6195ad0b6dacd860f039285affa9ff7f23daa578 AS runtime

WORKDIR /app

COPY --from=build /app/prod/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/migrations ./migrations

ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321
CMD ["./dist/server/entry.mjs"]
