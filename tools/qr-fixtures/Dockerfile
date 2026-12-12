# Generates test/fixtures/qr-golden.json — the reference matrices src/qr.js is tested
# against. Dev-only; needs Docker. Everything here lives ONLY in this throwaway image
# (mirrors test/Dockerfile's jsdom approach): nothing is installed on the host and
# nothing here ships.
#
#  - qrcodegen: Nayuki's reference implementation. src/qr.js follows the same
#    algorithm (segment choice, ECC boost, mask penalty), so the two must agree BIT FOR BIT.
#  - qrcode: an independent encoder, compared with version, mask, mode and ECC forced.
#    It catches a mistake shared by Nayuki's code and our port.
#  - zbar (via pyzbar): a DECODER. Every fixture matrix is rendered and scanned, and must
#    read back as its input text — so "matches the fixture" also means "scans".
#
# Why not segno: its byte-mode bit stream differs from both encoders above, while still
# scanning correctly (measured 2026-12-12, segno 1.6.6, "HELLO" v1-M: 98 modules differ,
# both decode to HELLO). Two valid encoders need not agree bit for bit, so an
# independent library is only comparable where it provably makes the same choices.
#
# Debian slim, not Alpine: pyzbar locates libzbar with ctypes.util.find_library, which
# finds nothing on Alpine.
FROM python:3.12-slim
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends libzbar0 \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir --root-user-action=ignore \
       qrcodegen==1.8.0 qrcode==8.0 pyzbar==0.1.9 pillow==11.0.0
CMD ["python3", "-I", "/work/web/tools/qr-fixtures/gen.py", "/out/qr-golden.json"]
