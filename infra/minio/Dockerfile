
# Match the source revision used by the original asset environment.
# Build context is only infra/minio; application assets and env files are excluded.

FROM golang:1.24.8-alpine3.22 AS build

# Iranian Alpine mirrors
RUN sed -i 's#https://dl-cdn.alpinelinux.org/alpine#https://mirror.arvancloud.ir/alpine#g' /etc/apk/repositories \
    && apk update \
    && apk add --no-cache git ca-certificates

WORKDIR /src

RUN git init . \
    && git remote add origin https://github.com/minio/minio.git \
    && git fetch --depth 1 origin 7aac2a2c5b7c882e68c1ce017d8256be2feea27f \
    && git checkout --detach FETCH_HEAD

# Iranian Go proxy + fallbacks
ARG GOPROXY="https://mirror-go.pkg.shecan.ir/,https://goproxy.cn,https://proxy.golang.org"

RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    go env -w GOPROXY="${GOPROXY}" \
    && CGO_ENABLED=0 go build -p 2 -trimpath -o /out/minio .

# Runtime
FROM debian:bookworm-slim

# Iranian Debian mirrors
RUN sed -i 's#deb.debian.org/debian#mirror.arvancloud.ir/debian#g; s#security.debian.org/debian-security#mirror.arvancloud.ir/debian-security#g' /etc/apt/sources.list.d/debian.sources \
    && apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

LABEL org.opencontainers.image.source="https://github.com/minio/minio" \
      org.opencontainers.image.revision="7aac2a2c5b7c882e68c1ce017d8256be2feea27f" \
      org.opencontainers.image.licenses="AGPL-3.0-only"

COPY --from=build /out/minio /usr/local/bin/minio

ENTRYPOINT ["/usr/local/bin/minio"]
