
# Match the source revision used by the original asset environment.
# Build context is only infra/minio; application assets and env files are excluded.

FROM golang:1.24.8-alpine3.22 AS build-deps

# Iranian Alpine mirror (main + community repositories for the Alpine version).
ARG ALPINE_MIRROR=http://mirror-linux.runflare.com/alpine
ARG ALPINE_VERSION=v3.22
RUN printf '%s\n%s\n' \
        "${ALPINE_MIRROR}/${ALPINE_VERSION}/main" \
        "${ALPINE_MIRROR}/${ALPINE_VERSION}/community" > /etc/apk/repositories \
    && apk add --no-cache git ca-certificates

FROM build-deps AS build
WORKDIR /src

RUN git init . \
    && git remote add origin https://github.com/minio/minio.git \
    && git fetch --depth 1 origin 7aac2a2c5b7c882e68c1ce017d8256be2feea27f \
    && git checkout --detach FETCH_HEAD

# Iranian Go proxy (checksum verification via GOSUMDB stays enabled).
ARG GOPROXY="https://mirror-go.runflare.com"

RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go env -w GOPROXY="${GOPROXY}" \
    && CGO_ENABLED=0 go build -p 2 -trimpath -o /out/minio .

# Install runtime tools independently of the MinIO compilation.
FROM debian:bookworm-slim AS runtime-deps

ARG DEBIAN_MIRROR=https://mirror.kargadan.ir/repository/debian-proxy
ARG DEBIAN_SECURITY_MIRROR=https://mirror.kargadan.ir/repository/debian-security-proxy

# Bootstrap HTTPS before installing Debian's own CA bundle.
COPY --from=build-deps /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt

RUN sed -i -E "s#https?://(deb|security)\.debian\.org/debian-security#${DEBIAN_SECURITY_MIRROR}#g; s#https?://deb\.debian\.org/debian#${DEBIAN_MIRROR}#g" /etc/apt/sources.list.d/debian.sources \
    && apt-get -o Acquire::Retries=3 update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

FROM runtime-deps AS runtime

LABEL org.opencontainers.image.source="https://github.com/minio/minio" \
      org.opencontainers.image.revision="7aac2a2c5b7c882e68c1ce017d8256be2feea27f" \
      org.opencontainers.image.licenses="AGPL-3.0-only"

COPY --from=build /out/minio /usr/local/bin/minio

ENTRYPOINT ["/usr/local/bin/minio"]
