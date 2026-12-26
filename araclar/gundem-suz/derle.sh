#!/usr/bin/env bash
# Mevzuat gündemi iş akışının kullandığı süzme programını yeniden derler.
# Radar'ın puanlama kuralları değişince çalıştırılır:
#   araclar/gundem-suz/derle.sh <mevzuat-radari klasörü>
# Program durağan (musl) derlenir; sistem kitaplığı sürümünden etkilenmez.
set -euo pipefail
burasi="$(cd "$(dirname "$0")" && pwd)"
radar="$(cd "${1:?kullanım: derle.sh <mevzuat-radari klasörü>}" && pwd)"
hedef=x86_64-unknown-linux-musl
gecici="$(mktemp -d)"
trap 'rm -rf "$gecici"' EXIT

mkdir "$gecici/src"
cp "$burasi/main.rs" "$gecici/src/main.rs"
cp "$radar/Cargo.lock" "$gecici/Cargo.lock"
cat > "$gecici/Cargo.toml" <<TOML
[package]
name = "gundem-suz"
version = "0.0.0"
edition = "2021"

[dependencies]
mevzuat-radari = { path = "$radar" }

[profile.release]
strip = true
lto = true
codegen-units = 1
panic = "abort"
TOML

# Derleyen bilgisayarın klasör yolları programa yazılmasın.
export RUSTFLAGS="--remap-path-prefix=$HOME=/k --remap-path-prefix=$radar=/radar --remap-path-prefix=$gecici=/g"
cargo build --release --target "$hedef" --manifest-path "$gecici/Cargo.toml" --target-dir "$gecici/target"
install -m 755 "$gecici/target/$hedef/release/gundem-suz" "$burasi/gundem-suz"
ls -l "$burasi/gundem-suz"
