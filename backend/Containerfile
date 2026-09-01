# Multi-stage build for gPOS Rust Backend
FROM rust:1.85-alpine AS builder

RUN apk add --no-cache musl-dev

WORKDIR /app

# Cache dependency compilation layer
COPY Cargo.toml Cargo.lock* ./
RUN mkdir src && echo "fn main() {}" > src/main.rs && cargo build --release && rm -rf src

# Build actual application
COPY src ./src
RUN touch src/main.rs && cargo build --release

# Final runtime image (Minimal ~15MB)
FROM alpine:3.21 AS runner

RUN apk add --no-cache ca-certificates libgcc

WORKDIR /app

COPY --from=builder /app/target/release/gpos-backend /app/gpos-backend

RUN mkdir -p /data

ENV DATABASE_PATH=/data/gpos.db
ENV PORT=8080
ENV RUST_LOG=info

EXPOSE 8080
VOLUME ["/data"]

CMD ["/app/gpos-backend"]
