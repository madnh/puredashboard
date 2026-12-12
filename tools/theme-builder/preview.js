// Fills the component preview with sample data. The theme itself is applied by the builder
// (it adopts the edited stylesheet into this document), so nothing here is theme-aware.
import "../../src/layout.js"; import "../../src/nav.js"; import "../../src/breadcrumb.js";
import "../../src/button.js"; import "../../src/tag.js"; import "../../src/badge.js";
import "../../src/avatar.js"; import "../../src/card.js"; import "../../src/statistic.js";
import "../../src/alert.js"; import "../../src/input.js"; import "../../src/select.js";
import "../../src/date.js"; import "../../src/textarea.js"; import "../../src/switch.js";
import "../../src/checkbox.js"; import "../../src/segmented.js"; import "../../src/slider.js";
import "../../src/tabs.js"; import "../../src/table.js"; import "../../src/progress.js";
import { dialog } from "../../src/dialog.js";
import { menu } from "../../src/menu.js";
import { toast } from "../../src/toast.js";

const $ = (id) => document.getElementById(id);

$("nav").items = [
  { heading: "Platform", children: [
    { label: "Overview", href: "#/" },
    { label: "Services", href: "#/services", badge: "12" },
    { label: "Deployments", children: [
      { label: "Production", href: "#/deploys/prod" },
      { label: "Staging", href: "#/deploys/staging" },
    ] },
  ] },
  { heading: "Account", children: [
    { label: "Alerts", href: "#/alerts", badge: "3" },
    { label: "Settings", href: "#/settings" },
  ] },
];
$("nav").current = "#/";
$("crumbs").items = [{ label: "Home", href: "#/" }, { label: "Overview" }];

const kpi = (title, value, opts) => {
  const card = document.createElement("puredashboard-card");
  card.append(Object.assign(document.createElement("puredashboard-statistic"), { title, value }, opts));
  return card;
};
$("kpis").append(
  kpi("Requests / day", 1250341, { trend: "up" }),
  kpi("Uptime", 99.98, { suffix: " %", precision: 2, trend: "up" }),
  kpi("Active services", 9),
  kpi("Error rate", 0.42, { suffix: " %", precision: 2, trend: "down" }),
);

$("region").options = ["us-east-1", "eu-west-1", "ap-southeast-1"];
$("region").value = "eu-west-1";
$("seg").options = ["Day", "Week", "Month"];
$("tabs").tabs = [{ id: "all", label: "All" }, { id: "web", label: "Web" }, { id: "jobs", label: "Jobs" }];

const table = $("table");
table.columns = [
  { key: "name", label: "Service", sortable: true },
  { key: "region", label: "Region" },
  { key: "status", label: "Status" },
  { key: "rps", label: "Req/s", sortable: true, align: "right" },
];
table.rows = [
  { id: 1, name: "api-gateway", region: "us-east-1", status: "healthy", rps: 1840 },
  { id: 2, name: "media-cdn", region: "eu-west-1", status: "degraded", rps: 920 },
  { id: 3, name: "billing-cron", region: "us-east-1", status: "down", rps: 0 },
  { id: 4, name: "auth", region: "ap-southeast-1", status: "healthy", rps: 410 },
];

$("open-dialog").addEventListener("click", () => {
  dialog({
    title: "Rotate auth keys",
    size: "sm",
    content: "Clients using the old keys stop working in 24 hours.",
    actions: [{ label: "Cancel", value: "cancel" }, { label: "Rotate", value: "ok", variant: "primary" }],
  }).show();
});
$("open-menu").addEventListener("click", (e) => {
  menu(e.currentTarget, [
    { label: "Rename", value: "rename", shortcut: "F2" },
    { group: "Sort by", radio: "name", items: [{ label: "Name", value: "name" }, { label: "Date", value: "date" }] },
    { separator: true },
    { label: "Delete", value: "delete", danger: true },
  ]);
});
$("open-toast").addEventListener("click", () => toast.success("Saved"));
