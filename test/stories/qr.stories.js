import { el, hstack } from "./_util.js";

const TOTP = "otpauth://totp/PureDashboard:ada@example.com?secret=JBSWY3DPEHPK3PXP&issuer=PureDashboard";

// The phone scan test cases — ONE list, shared with test/qr-scan.html. Each is drawn
// twice: A with the ECI (UTF-8) header, B without. Measured 2026-12-12: zbar misreads 1B,
// 2B and 7B; the iPhone 15 Pro camera and Zalo read all of them.
export const SCAN_CASES = [
  { title: "Một chữ Latin có dấu (zbar đọc sai khi không có ECI)", value: "café" },
  { title: "Một ký tự", value: "ñ" },
  { title: "Tiền tệ tiếng Việt", value: "Tiền: 100.000đ" },
  { title: "Câu tiếng Việt", value: "Xin chào, thế giới! Đây là mã QR tiếng Việt." },
  { title: "Tên người", value: "Nguyễn Thị Ánh Tuyết" },
  { title: "Emoji", value: "😀 QR ✓" },
  { title: "Tiếng Nhật (đối chứng)", value: "こんにちは" },
  { title: "Chỉ có ASCII (đối chứng: A và B phải cùng đọc đúng)", value: "https://example.com/a?b=c" },
];

// One labelled code: the QR plus "1A — có ECI" under it.
export const scanFigure = (value, eci, label, size = 160) => {
  const qr = el("puredashboard-qr", { value, eci, size: String(size), ecc: "M" });
  const cap = el("figcaption", { style: "font-size:13px; margin-top:6px" }, [
    el("b", { textContent: label, style: "font-size:15px" }),
    document.createTextNode(eci === "on" ? " — có ECI" : " — không có ECI"),
  ]);
  return el("figure", { style: "margin:0; text-align:center" }, [qr, cap]);
};

// One case card: number + title, the exact text to compare against, then A and B.
export const scanCase = ({ title, value }, i) => el("section", {
  style: "border:1px solid var(--border, #d4d4d8); border-radius:10px; padding:14px",
}, [
  el("div", { textContent: `${i + 1}. ${title}`, style: "font-weight:600; margin-bottom:4px" }),
  el("code", { textContent: value, style: "display:block; font-size:13px; margin-bottom:12px; word-break:break-all; opacity:.85" }),
  el("div", { style: "display:flex; gap:20px; justify-content:center" }, [
    scanFigure(value, "on", `${i + 1}A`), scanFigure(value, "off", `${i + 1}B`),
  ]),
]);

// "Try your own content": controls on the left, the code on the right in a box of FIXED
// size — the same whether the code is drawn, empty or too long — so typing, clearing the
// field or switching options never moves anything on the page.
const PLAY_SIZE = 220;         // the code's width/height
const PLAY_ACTIONS = 36;       // gap + the download buttons' row under it
function playground() {
  const input = el("puredashboard-input", { value: "Tiền: 100.000đ — Nguyễn Văn A", placeholder: "Nội dung QR" });
  const eci = el("puredashboard-segmented", { options: ["auto", "on", "off"], value: "auto" });
  const ecc = el("puredashboard-segmented", { options: ["L", "M", "Q", "H"], value: "M" });
  const qr = el("puredashboard-qr", { size: String(PLAY_SIZE), downloadable: true, filename: "qr-test" });
  const info = el("div", { style: "font-size:13px; opacity:.8; min-height:2.8em; line-height:1.4" });
  // Stands in for the code while there is nothing to draw: same square, same place.
  const placeholder = el("div", {
    textContent: "Chưa có nội dung",
    style: `position:absolute; top:0; left:0; width:${PLAY_SIZE}px; height:${PLAY_SIZE}px; box-sizing:border-box;`
      + " display:flex; align-items:center; justify-content:center; font-size:13px; opacity:.6;"
      + " border:1px dashed var(--border, #a1a1aa); border-radius:8px",
  });
  qr.addEventListener("render", (e) => {
    const d = e.detail;
    // display, not the `hidden` attribute: the inline display:flex would override [hidden].
    placeholder.style.display = d.empty ? "flex" : "none";
    info.textContent = d.error ? "Quá dài cho một mã QR"
      : d.empty ? "Nhập nội dung để tạo mã"
      : `Version ${d.version} (${d.size}×${d.size} module) · ECC ${d.ecc} · mask ${d.mask} · ECI ${qr.eci}`;
  });
  const sync = () => { qr.value = input.value; qr.eci = eci.value; qr.ecc = ecc.value; };
  input.addEventListener("input", sync);
  eci.addEventListener("change", sync);
  ecc.addEventListener("change", sync);
  sync();
  const row = (label, control) => el("div", { style: "display:flex; gap:12px; align-items:center" }, [
    el("span", { textContent: label, style: "width:40px; font-size:13px" }), control,
  ]);
  const controls = el("div", { style: "flex:1 1 300px; min-width:0; display:grid; gap:12px; align-content:start" }, [
    input, row("ECI", eci), row("ECC", ecc), info,
  ]);
  const codeBox = el("div", {
    style: `flex:0 0 ${PLAY_SIZE}px; width:${PLAY_SIZE}px; height:${PLAY_SIZE + PLAY_ACTIONS}px; position:relative; overflow:hidden`,
  }, [qr, placeholder]);
  return el("div", { style: "display:flex; flex-wrap:wrap; gap:24px; align-items:flex-start; max-width:760px" }, [controls, codeBox]);
}

export default {
  tag: "puredashboard-qr",
  title: "Data display/QR code",
  stories: [
    { name: "URL", render: () => el("puredashboard-qr", { value: "https://example.com/" }) },
    { name: "2FA enrolment (otpauth://)", render: () => el("puredashboard-qr", {
      value: TOTP, size: "200", labels: { label: "Authenticator setup code" },
    }) },
    { name: "Try your own content", notes: "Type text, pick ECI and the minimum ECC; the line above the code shows what was actually used (ECC may be raised for free).", render: playground },
    { name: "Phone scan test: A = ECI on, B = ECI off", notes: "Scan each code and compare with the text printed above it. Report by number, e.g. \"1B wrong\".", render: () => el("div", {
      style: "display:grid; grid-template-columns:repeat(auto-fill, minmax(380px, 1fr)); gap:14px",
    }, SCAN_CASES.map(scanCase)) },
    { name: "Downloadable", render: () => el("puredashboard-qr", {
      value: "https://example.com/invite/7f3a", downloadable: true, filename: "invite",
    }) },
    // ecc is a MINIMUM: it is raised while the code stays the same size, so here M and Q
    // both come out as version 4 at Q. Higher ECC survives more damage but needs more modules.
    { name: "Error correction L / M / Q / H (a minimum, raised when free)", render: () => hstack(["L", "M", "Q", "H"].map((ecc) =>
      el("puredashboard-qr", { value: "https://example.com/order/2026-12-12/7f3a9c", ecc, size: "140" }))) },
    { name: "Too much data: default / label function / app's own content (error event)", notes: "Like <img onerror>: qr.onerror or addEventListener(\"error\"). detail = { code, ecc, bits, maxBits }. preventDefault() drops the built-in message so the app can put its own content in.", render: () => {
      const TOO_LONG = "x".repeat(3000);
      // 1. built-in message
      const plain = el("puredashboard-qr", { value: TOO_LONG, size: "180" });
      // 2. the label as a function of the error detail
      const counted = el("puredashboard-qr", { value: TOO_LONG, size: "180", labels: {
        tooLong: (d) => `Dài quá ${Math.ceil((d.bits - d.maxBits) / 8)} byte so với giới hạn ở mức ${d.ecc}`,
      } });
      // 3. the app takes over: cancel the built-in message, show its own content
      const custom = el("puredashboard-qr", { size: "180" });
      custom.onerror = (e) => {
        e.preventDefault();
        custom.append(el("div", {
          style: "width:180px; box-sizing:border-box; padding:12px; border:1px solid var(--border, #a1a1aa); border-radius:8px; font-size:13px",
        }, [
          el("b", { textContent: "Không tạo được mã QR" }),
          el("div", { textContent: "Nội dung quá dài. Hãy dùng link rút gọn.", style: "margin-top:4px; opacity:.8" }),
        ]));
      };
      custom.value = TOO_LONG;
      return el("div", { style: "display:flex; gap:20px; flex-wrap:wrap; align-items:flex-start" }, [plain, counted, custom]);
    } },
  ],
};
