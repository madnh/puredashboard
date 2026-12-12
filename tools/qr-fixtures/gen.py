"""Generate test/fixtures/qr-golden.json — reference QR matrices for src/qr.js.

Runs inside the throwaway image built by ./Dockerfile (see ./Makefile). Two kinds of case:

  lib "qrcodegen" — automatic settings, exactly as src/qr.js's encodeQR() defaults
                    (same segment choice, ECC boost and mask penalty as Nayuki's code).
  lib "qrcode"    — an INDEPENDENT encoder, with version, mask, mode and ECC forced so
                    its automatic choices cannot differ. Every such case is also
                    encoded by qrcodegen with the same forced settings and the two
                    must agree, or this script fails.

Every expected matrix, of either kind, is then rendered to an image and DECODED with
zbar; it must read back as the input text or this script fails. So the fixture is
cross-checked and proven scannable before it is ever written.

A matrix row is stored as hex, MSB = leftmost module, padded with zero bits to a
multiple of 4. Dark module = 1. No quiet zone.
"""
import json
import sys

import qrcode
from PIL import Image
from pyzbar.pyzbar import decode
from qrcodegen import DataTooLongError, QrCode, QrSegment

ECC = {"L": QrCode.Ecc.LOW, "M": QrCode.Ecc.MEDIUM, "Q": QrCode.Ecc.QUARTILE, "H": QrCode.Ecc.HIGH}
ECC_NAME = {0: "L", 1: "M", 2: "Q", 3: "H"}


def pseudo_text(n, alphabet, seed):
    """Deterministic varied text (so long cases exercise different masks)."""
    x = seed
    out = []
    for _ in range(n):
        x = (x * 1103515245 + 12345) & 0x7FFFFFFF
        out.append(alphabet[(x >> 16) % len(alphabet)])
    return "".join(out)


PRINTABLE = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -_.:/?=&%#"
ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:"


def rows_of(get, size):
    rows = []
    for y in range(size):
        bits = "".join("1" if get(x, y) else "0" for x in range(size))
        bits += "0" * (-len(bits) % 4)
        rows.append("".join(format(int(bits[i:i + 4], 2), "x") for i in range(0, len(bits), 4)))
    return rows


def segments(text, mode, eci=False):
    # ECI 26 declares the byte segments UTF-8. Without it a scanner GUESSES the charset:
    # zbar reads UTF-8 "café" as Shift-JIS "caf矇". src/qr.js adds it automatically
    # when the text is not plain ASCII; `eci` here is that resolved decision.
    return ([QrSegment.make_eci(26)] if eci else []) + _segments(text, mode)


def _segments(text, mode):
    if mode == "auto":
        return QrSegment.make_segments(text)
    if mode == "byte":
        return [QrSegment.make_bytes(text.encode("utf-8"))]
    if mode == "numeric":
        return [QrSegment.make_numeric(text)]
    if mode == "alphanumeric":
        return [QrSegment.make_alphanumeric(text)]
    raise ValueError(mode)


def nayuki(text, ecc, mode="auto", boost=True, mask=-1, minv=1, maxv=40, eci=False):
    try:
        q = QrCode.encode_segments(segments(text, mode, eci), ECC[ecc], minv, maxv, mask, boost)
    except DataTooLongError:
        return {"error": "too-long"}
    return {
        "version": q.get_version(),
        "ecc": ECC_NAME[q.get_error_correction_level().ordinal],
        "mask": q.get_mask(),
        "size": q.get_size(),
        "rows": rows_of(q.get_module, q.get_size()),
    }


cases = []


def auto(text, ecc, mode="auto", boost=True, mask=-1, minv=1, maxv=40, eci=None, misread=False, note=""):
    if eci is None:  # src/qr.js's default: ECI only when the text is not plain ASCII
        eci = any(ord(ch) > 127 for ch in text)
    cases.append({
        "lib": "qrcodegen", "note": note, "text": text, "ecc": ecc, "mode": mode, "eci": eci,
        "boostEcc": boost, "mask": mask, "minVersion": minv, "maxVersion": maxv,
        "misread": misread,
        "expect": nayuki(text, ecc, mode, boost, mask, minv, maxv, eci),
    })


QRCODE_MODE = {"byte": qrcode.util.MODE_8BIT_BYTE, "numeric": qrcode.util.MODE_NUMBER,
               "alphanumeric": qrcode.util.MODE_ALPHA_NUM}
QRCODE_ECC = {"L": qrcode.constants.ERROR_CORRECT_L, "M": qrcode.constants.ERROR_CORRECT_M,
              "Q": qrcode.constants.ERROR_CORRECT_Q, "H": qrcode.constants.ERROR_CORRECT_H}


def forced(text, ecc, version, mask, mode="byte", note=""):
    c = qrcode.QRCode(version=version, error_correction=QRCODE_ECC[ecc], mask_pattern=mask, border=0)
    data = text.encode("utf-8")  # QRData(check_data=False) wants bytes in every mode
    c.add_data(qrcode.util.QRData(data, mode=QRCODE_MODE[mode], check_data=False))
    c.make(fit=False)
    m = c.get_matrix()
    size = len(m)
    expect = {"version": version, "ecc": ecc, "mask": mask, "size": size,
              "rows": rows_of(lambda x, y: m[y][x], size)}
    other = nayuki(text, ecc, mode, False, mask, version, version)
    if other != expect:
        sys.exit(f"qrcode and qrcodegen DISAGREE on {note or text!r} (v{version} {ecc} mask {mask} {mode})")
    cases.append({
        "lib": "qrcode", "note": note, "text": text, "ecc": ecc, "mode": mode, "eci": False,
        "misread": False, "boostEcc": False, "mask": mask, "minVersion": version, "maxVersion": version,
        "expect": expect,
    })


def scan(case):
    """Render the expected matrix (4-module quiet zone) and decode it with zbar."""
    e = case["expect"]
    n, b = e["size"], 4
    im = Image.new("L", (n + 2 * b, n + 2 * b), 255)
    px = im.load()
    for y, row in enumerate(e["rows"]):
        bits = bin(int(row, 16))[2:].zfill(len(row) * 4)
        for x in range(n):
            if bits[x] == "1":
                px[x + b, y + b] = 0
    im = im.resize(((n + 2 * b) * 4,) * 2, Image.NEAREST)
    got = [d.data.decode("utf-8") for d in decode(im)]
    if case["misread"]:
        # The hazard ECI exists for: this case must still be MISREAD, or it no longer
        # demonstrates anything.
        if len(got) != 1 or got[0] == case["text"]:
            sys.exit(f"expected zbar to misread {case['note']!r} without ECI; got {got}")
        case["zbar"] = got[0]
    elif got != [case["text"]]:
        sys.exit(f"zbar could not read back {case['note'] or case['text'][:40]!r}: got {[g[:40] for g in got]}")


# ---- automatic settings (what <puredashboard-qr> does by default) -------------------
auto("", "M", note="empty")
for e in "LMQH":
    auto("8675309", e, note="numeric")
    auto("HELLO WORLD", e, note="alphanumeric")
    auto("https://example.com/a?b=c", e, note="byte url")
auto("0", "L", note="single digit")
auto("café", "M", note="latin-1 char, UTF-8 + ECI")
auto("café", "M", eci=False, misread=True, note="latin-1 char WITHOUT ECI (zbar misreads)")
auto("ñ", "L", note="single latin-1 char + ECI")
auto("Tiền: 100.000đ", "M", eci=False, note="vietnamese without ECI")
auto("Xin chào, thế giới! Đây là mã QR tiếng Việt.", "Q", note="vietnamese")
auto("😀 QR ✓", "L", note="astral-plane emoji")
auto("otpauth://totp/PureDashboard:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=PureDashboard",
     "M", note="totp uri")
auto("WIFI:T:WPA;S:office;P:p@ss;w0rd;;", "Q", note="wifi")
auto("HELLO WORLD", "L", boost=False, note="no ecc boost")
auto("https://example.com/a?b=c", "L", boost=False, note="no ecc boost, byte")
for m in range(8):
    auto("https://example.com/mask", "M", mask=m, note=f"forced mask {m}")
auto("hi", "M", minv=10, note="min version 10")
# version 7+ carries the version-information blocks; 10 and 27 are where the
# character-count field widens; 40 is the largest symbol.
for i, (n, e) in enumerate([(120, "M"), (200, "L"), (400, "Q"), (900, "M"), (1500, "L"), (2953, "L")]):
    auto(pseudo_text(n, PRINTABLE, 7 + i), e, note=f"byte {n} chars")
auto(pseudo_text(7089, "0123456789", 3), "L", note="numeric max (v40-L)")
auto(pseudo_text(4296, ALNUM, 5), "L", note="alphanumeric max (v40-L)")
auto(pseudo_text(1000, "0123456789", 9), "H", note="numeric 1000 H")
auto(pseudo_text(2954, PRINTABLE, 1), "L", note="one byte too long")
auto(pseudo_text(1300, PRINTABLE, 2), "H", note="too long for H")

# ---- an independent encoder, everything forced --------------------------------------
forced("HELLO", "M", 1, 0, note="qrcode v1")
forced("https://example.com/", "L", 2, 5, note="qrcode v2")
forced("Xin chào thế giới", "Q", 4, 3, note="qrcode v4 vietnamese")
forced(pseudo_text(60, PRINTABLE, 11), "H", 9, 6, note="qrcode v9")
forced(pseudo_text(300, PRINTABLE, 12), "M", 14, 1, note="qrcode v14")
forced(pseudo_text(700, PRINTABLE, 13), "Q", 28, 4, note="qrcode v28")
forced(pseudo_text(1200, PRINTABLE, 14), "L", 40, 7, note="qrcode v40")
forced("0123456789012345", "M", 2, 2, mode="numeric", note="qrcode numeric")
forced("PUREDASHBOARD QR-01", "H", 3, 6, mode="alphanumeric", note="qrcode alphanumeric")

if sum(c["lib"] == "qrcode" for c in cases) == 0:
    sys.exit("no independent cases ran")
scanned = 0
for c in cases:
    if "error" not in c["expect"]:
        scan(c)
        scanned += 1
if scanned == 0:
    sys.exit("nothing was scanned")

with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump({
        "_comment": "GENERATED by tools/qr-fixtures (make -C tools/qr-fixtures). Do not edit by hand.",
        "cases": cases,
    }, f, ensure_ascii=False, separators=(",", ":"))
    f.write("\n")
print(f"wrote {sys.argv[1]}: {len(cases)} cases "
      f"({sum(c['lib'] == 'qrcode' for c in cases)} cross-checked against qrcode, {scanned} decoded by zbar)")
