/*
  React → Vanilla conversion notes (implementation):
  - State lives in plain JS objects (no React).
  - Rendering is done by cloning <template> nodes and injecting them into the DOM.
  - Router: hash-based (#/upload) to stay functional when opened directly from disk.
  - Charts: Chart.js replaces Recharts.
  - QR: qrcodejs replaces qrcode.react.
  - Toasts: tiny custom toast system replaces sonner.
*/

(() => {
  // -----------------------------
  // Utilities
  // -----------------------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  function formatDateLong(d) {
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function formatTimeLong(d) {
    return d.toLocaleTimeString("en-US");
  }

  function formatDateShort(d) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function formatTimeShort(d) {
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function fmtMoneyPHP(n) {
    return `₱${n.toLocaleString("en-PH", { maximumFractionDigits: 0 })}`;
  }

  function fmtInt(n) {
    return n.toLocaleString("en-US");
  }

  function formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  }

  function escapeHtml(str = "") {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  // Custom inline SVG icon for Failed Transactions (matches the uploaded "failed" document+X style)
  const FAILED_TX_ICON_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 24 24"
     width="16" height="16"
     fill="none"
     stroke="currentColor"
     stroke-width="2"
     stroke-linecap="round"
     stroke-linejoin="round"
     aria-hidden="true">
  <!-- Document -->
  <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"/>
  <path d="M14 2v4a2 2 0 0 0 2 2h4"/>
  <path d="M14 2l6 6"/>

  <!-- Lines -->
  <path d="M8 10h6"/>
  <path d="M8 14h5"/>

  <!-- Fail badge -->
  <circle cx="17" cy="17" r="4"/>
  <path d="M15.6 15.6l2.8 2.8"/>
  <path d="M18.4 15.6l-2.8 2.8"/>
</svg>
`.trim();


  // -----------------------------
  // Toasts (sonner replacement)
  // -----------------------------
  function toast(type, title, description = "") {
    const wrap = $("#toasts");
    const tpl = $("#tplToast");
    const node = tpl.content.firstElementChild.cloneNode(true);

    $(".toast-title", node).textContent = title;
    $(".toast-desc", node).textContent = description;

    // subtle type accent (no extra CSS needed)
    if (type === "error") node.style.borderColor = "rgba(239,68,68,0.35)";
    if (type === "success") node.style.borderColor = "rgba(34,197,94,0.35)";
    if (type === "info") node.style.borderColor = "rgba(59,130,246,0.35)";

    wrap.appendChild(node);
    setTimeout(() => {
      node.style.opacity = "0";
      node.style.transform = "translateY(-4px)";
      node.style.transition = "opacity 180ms ease, transform 180ms ease";
      setTimeout(() => node.remove(), 220);
    }, 3200);
  }

  // -----------------------------
  // Mock data (same logic as DashboardPage.tsx)
  // -----------------------------
  function generateWarnings() {
    return [
      { id: "warn-1", type: "ink", severity: "critical", message: "Black ink cartridge critically low", value: 5, maxValue: 100, unit: "ml" },
      { id: "warn-2", type: "ink", severity: "warning", message: "Cyan ink cartridge running low", value: 18, maxValue: 100, unit: "ml" },
      { id: "warn-3", type: "ink", severity: "warning", message: "Yellow ink cartridge running low", value: 20, maxValue: 100, unit: "ml" },
      { id: "warn-4", type: "ink", severity: "warning", message: "Magenta ink cartridge running low", value: 16, maxValue: 100, unit: "ml" },
      { id: "warn-5", type: "paper", severity: "warning", message: "Paper tray 1 low on A4 sheets", value: 45, maxValue: 500, unit: "sheets" },
    ];
  }

  function generateLogs() {
    const errors = [
      "Coin not accepted - Invalid denomination",
      "Transaction failed - Insufficient funds",
      "Paper jam detected in tray 2",
      "Network connection timeout",
      "Printer offline - Check connection",
      "Low ink warning - Cyan cartridge",
      "Payment processing error - Card declined",
      "Document upload failed - File too large",
      "Authentication error - Session expired",
      "Coin slot blocked - Maintenance required",
    ];

    const warnings = [
      "Low paper warning - Tray 1",
      "Toner level below 20%",
      "Scheduled maintenance due in 2 days",
      "High temperature detected",
    ];

    const infos = [
      "System backup completed successfully",
      "Daily report generated",
      "Firmware update available",
    ];

    const logs = [];
    const now = new Date();

    for (let i = 0; i < 15; i++) {
      const timestamp = new Date(now.getTime() - i * 30 * 60 * 1000);
      const rand = Math.random();

      if (rand < 0.6) {
        logs.push({
          id: `log-${i}`,
          timestamp,
          type: "error",
          message: errors[Math.floor(Math.random() * errors.length)],
          details: `Error code: ERR${Math.floor(1000 + Math.random() * 9000)}`,
        });
      } else if (rand < 0.85) {
        logs.push({
          id: `log-${i}`,
          timestamp,
          type: "warning",
          message: warnings[Math.floor(Math.random() * warnings.length)],
        });
      } else {
        logs.push({
          id: `log-${i}`,
          timestamp,
          type: "info",
          message: infos[Math.floor(Math.random() * infos.length)],
        });
      }
    }

    logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return logs;
  }

  function generateDailyData() {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        successful: Math.floor(Math.random() * 50) + 100,
        failed: Math.floor(Math.random() * 15) + 5,
      });
    }
    return data;
  }

  function generateWeeklyData() {
    const data = [];
    for (let i = 11; i >= 0; i--) {
      data.push({
        date: `Week ${12 - i}`,
        successful: Math.floor(Math.random() * 300) + 600,
        failed: Math.floor(Math.random() * 50) + 20,
      });
    }
    return data;
  }

  function generateMonthlyData() {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const data = [];
    for (let i = 11; i >= 0; i--) {
      const monthIndex = (new Date().getMonth() - i + 12) % 12;
      data.push({
        date: months[monthIndex],
        successful: Math.floor(Math.random() * 1000) + 2000,
        failed: Math.floor(Math.random() * 150) + 50,
      });
    }
    return data;
  }

  function generateYearlyData() {
    const data = [];
    const currentYear = new Date().getFullYear();
    for (let i = 4; i >= 0; i--) {
      data.push({
        date: String(currentYear - i),
        successful: Math.floor(Math.random() * 10000) + 20000,
        failed: Math.floor(Math.random() * 1000) + 500,
      });
    }
    return data;
  }

  function eachDayOfInterval(from, to) {
    const days = [];
    const start = new Date(from);
    const end = new Date(to);
    start.setHours(0,0,0,0);
    end.setHours(0,0,0,0);

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
    return days;
  }

  function formatMMMdd(d) {
    return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
  }

  function generateCustomDateData(from, to) {
    const dateArray = eachDayOfInterval(from, to);
    return dateArray.map((date) => ({
      date: formatMMMdd(date),
      successful: Math.floor(Math.random() * 50) + 100,
      failed: Math.floor(Math.random() * 15) + 5,
    }));
  }

  // -----------------------------
  // State
  // -----------------------------
  const state = {
    route: "/",

    timeRange: "daily", // daily | weekly | monthly
    customDateRange: {
      from: new Date(new Date().setDate(new Date().getDate() - 7)),
      to: new Date(),
    },

    logs: generateLogs(),
    warnings: generateWarnings(),

    // Upload page
    uploadedFiles: [],
    selectedFileId: null,
    isDragging: false,

    // Chart instances
    txChart: null,
    pieChart: null,

    // QR instance
    qr: null,
  };

  // -----------------------------
  // Router (React Router replacement)
  // -----------------------------
  function getHashRoute() {
    const raw = (location.hash || "#/" ).slice(1);
    return raw.startsWith("/") ? raw : `/${raw}`;
  }

  function setRoute(route) {
    state.route = route;

    const isUpload = route === "/upload";

    $("#pageDashboard").hidden = isUpload;
    $("#pageUpload").hidden = !isUpload;

    $("#headerSubtitle").textContent = isUpload ? "Upload Files for Printing" : "Administrator Dashboard";

    // (Re)render page-specific content (kept lightweight)
    if (isUpload) {
      renderUploadPage();
    } else {
      renderDashboardPage();
    }

    // refresh icons
    lucide.createIcons();
  }

  window.addEventListener("hashchange", () => setRoute(getHashRoute()));

  // -----------------------------
  // Component render helpers
  // -----------------------------
  function createCard(title) {
    const tpl = $("#tplCard");
    const node = tpl.content.firstElementChild.cloneNode(true);
    $(".card-title", node).textContent = title;
    return { node, body: $(".card-body", node) };
  }

  function createStatsCard({ title, value, icon, iconSvg, trend, subtitle }) {
  const tpl = $("#tplStatsCard");
  const node = tpl.content.firstElementChild.cloneNode(true);

  $(".eyebrow", node).textContent = title;

  const iconEl = $("[data-icon]", node);

  // ✅ Support custom inline SVG (no Lucide)
  if (iconSvg) {
    iconEl.removeAttribute("data-lucide");
    iconEl.innerHTML = iconSvg;
    iconEl.classList.add("icon-svg");
  } else {
    // Default Lucide behavior
    iconEl.setAttribute("data-lucide", icon);
  }

  $(".stat-value", node).textContent = value;

  if (trend) {
    const t = $(".stat-trend", node);
    t.hidden = false;
    t.textContent = `${trend.positive ? "↑" : "↓"} ${trend.value}`;
    t.style.color = trend.positive ? "#16a34a" : "#dc2626";
  }

  if (subtitle) {
    const s = $(".stat-sub", node);
    s.hidden = false;
    s.textContent = subtitle;
  }

  return node;
}


  function createWarningItem(w) {
    const tpl = $("#tplWarningItem");
    const node = tpl.content.firstElementChild.cloneNode(true);

    // icon mapping (from TSX)
    const iconMap = {
      ink: "droplet",
      paper: "file-text",
      maintenance: "wrench",
      temperature: "thermometer",
      connectivity: "wifi",
    };

    const sevClass = w.severity === "critical" ? "sev-critical" : w.severity === "warning" ? "sev-warning" : "sev-info";
    node.classList.add(sevClass);

    const iconEl = $("[data-icon]", node);
    iconEl.setAttribute("data-lucide", iconMap[w.type]);

    $(".warning-msg", node).textContent = w.message;

    // badge
    const badge = $("[data-badge]", node);
    badge.classList.add("badge");
    if (w.severity === "critical") {
      badge.classList.add("badge-destructive");
      badge.textContent = "Critical";
    } else if (w.severity === "warning") {
      badge.classList.add("badge-warning");
      badge.textContent = "Warning";
    } else {
      badge.classList.add("badge-secondary");
      badge.textContent = "Info";
    }

    // progress
    if (typeof w.value === "number" && typeof w.maxValue === "number") {
      const pct = clamp((w.value / w.maxValue) * 100, 0, 100);
      const wrap = $(".warning-progress", node);
      wrap.hidden = false;
      $(".warning-remaining", node).textContent = `${w.value} ${w.unit || ""} remaining`.trim();
      $(".warning-percent", node).textContent = `${pct.toFixed(0)}%`;
      const bar = $("[data-bar]", node);
      bar.style.width = `${pct}%`;
      bar.classList.add(w.severity === "critical" ? "bar-critical" : w.severity === "warning" ? "bar-warning" : "bar-info");
    }

    return node;
  }

  function createLogItem(log) {
    const tpl = $("#tplLogItem");
    const node = tpl.content.firstElementChild.cloneNode(true);

    const iconEl = $("[data-icon]", node);
    const badge = $("[data-badge]", node);

    if (log.type === "error") {
      iconEl.setAttribute("data-lucide", "x-circle");
      iconEl.style.color = "var(--red)";
      badge.classList.add("badge", "badge-sm", "badge-destructive");
    } else if (log.type === "warning") {
      iconEl.setAttribute("data-lucide", "alert-triangle");
      iconEl.style.color = "var(--yellow)";
      badge.classList.add("badge", "badge-sm", "badge-secondary");
    } else {
      iconEl.setAttribute("data-lucide", "info");
      iconEl.style.color = "var(--blue)";
      badge.classList.add("badge", "badge-sm", "badge-secondary");
    }

    badge.textContent = log.type.toUpperCase();

    $(".log-time", node).textContent = `${formatDateShort(log.timestamp)} at ${formatTimeShort(log.timestamp)}`;
    $(".log-msg", node).textContent = log.message;

    if (log.details) {
      const d = $(".log-details", node);
      d.hidden = false;
      d.textContent = log.details;
    }

    return node;
  }

  // Upload components
  const ALLOWED_TYPES = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/msword",
    "application/vnd.ms-excel",
    "application/vnd.ms-powerpoint",
  ];
  const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".xlsx", ".pptx", ".doc", ".xls", ".ppt"]; 

  function getFileEmoji(type, name) {
    const ext = (name.split(".").pop() || "").toLowerCase();
    if (type.includes("pdf") || ext === "pdf") return "📄";
    if (type.includes("word") || ext === "doc" || ext === "docx") return "📝";
    if (type.includes("sheet") || type.includes("excel") || ext === "xls" || ext === "xlsx") return "📊";
    if (type.includes("presentation") || type.includes("powerpoint") || ext === "ppt" || ext === "pptx") return "📽️";
    return "📄";
  }

  function generateQRCodeData(fileId) {
    return `https://kiosk-print.example.com/print/${fileId}`;
  }

  function createUploadedFileRow(file, isSelected) {
    const tpl = $("#tplUploadedFile");
    const node = tpl.content.firstElementChild.cloneNode(true);

    if (isSelected) node.classList.add("selected");

    $(".file-emoji", node).textContent = getFileEmoji(file.type, file.name);
    $(".file-name", node).textContent = file.name;

    const meta = `${formatFileSize(file.size)} • ${file.uploadDate.toLocaleDateString()} at ${file.uploadDate.toLocaleTimeString()}`;
    $(".file-meta", node).textContent = meta;

    $(".badge", node).textContent = file.id;

    node.addEventListener("click", () => {
      state.selectedFileId = file.id;
      renderUploadPage();
    });

    $(".file-remove", node).addEventListener("click", (e) => {
      e.stopPropagation();
      removeFile(file.id);
    });

    return node;
  }

  function removeFile(id) {
    state.uploadedFiles = state.uploadedFiles.filter(f => f.id !== id);
    if (state.selectedFileId === id) state.selectedFileId = state.uploadedFiles[0]?.id ?? null;
    toast("info", "File removed");
    renderUploadPage();
  }

  // -----------------------------
  // Dashboard rendering
  // -----------------------------
  function getChartData() {
    switch (state.timeRange) {
      case "daily": return generateDailyData();
      case "weekly": return generateWeeklyData();
      case "monthly": return generateMonthlyData();
      default: state.timeRange = "daily"; return generateDailyData();
    }
  }

  function getChartTitle() {
    const from = state.customDateRange.from;
    const to = state.customDateRange.to;
    switch (state.timeRange) {
      case "daily": return "Transaction Summary - Last 7 Days";
      case "weekly": return "Transaction Summary - Last 12 Weeks";
      case "monthly": return "Transaction Summary - Last 12 Months";
      default: return "Transaction Summary";
    }
  }

  function calcStats(chartData) {
    const successful = chartData.reduce((sum, item) => sum + item.successful, 0);
    const failed = chartData.reduce((sum, item) => sum + item.failed, 0);
    const totalTransactions = successful + failed;
    const totalPages = Math.floor(totalTransactions * 3.5);
    const colorPages = Math.floor(totalPages * 0.35);
    const bwPages = totalPages - colorPages;

    return {
      totalTransactions,
      successful,
      failed,
      totalPages,
      colorPages,
      bwPages,
      revenue: successful * 2.5,
    };
  }

  function renderDashboardPage() {
    // Stats cards
    const chartData = getChartData();
    const stats = calcStats(chartData);

    const statsGrid = $("#statsGrid");
    statsGrid.innerHTML = "";
    statsGrid.append(
      createStatsCard({ title: "Total Transactions", value: fmtInt(stats.totalTransactions), icon: "trending-up", trend: { value: "12.5% from last period", positive: true } }),
      createStatsCard({ title: "Total Pages Printed", value: fmtInt(stats.totalPages), icon: "file-text", subtitle: `${fmtInt(stats.successful)} successful` }),
      createStatsCard({ title: "Revenue Generated", value: fmtMoneyPHP(stats.revenue), icon: "philippine-peso", trend: { value: "8.2% from last period", positive: true } }),
      createStatsCard({
        title: "Failed Transactions",
        value: fmtInt(stats.failed),
        iconSvg: FAILED_TX_ICON_SVG,
        trend: { value: "3.1% from last period", positive: false },
      }),

    );

    // Warnings card
    const warningsSection = $("#warningsSection");
    warningsSection.innerHTML = "";
    const warningsCard = createCard("System Warnings & Alerts");

    // Add icon into title area (matches TSX)
    const titleRow = document.createElement("div");
    titleRow.className = "row gap-8";
    const titleIcon = document.createElement("i");
    titleIcon.setAttribute("data-lucide", "alert-triangle");
    titleIcon.className = "icon";
    titleIcon.style.color = "#ca8a04";
    const titleText = document.createElement("span");
    titleText.textContent = "System Warnings & Alerts";

    $(".card-title", warningsCard.node).textContent = "";
    titleRow.append(titleIcon, titleText);
    $(".card-title", warningsCard.node).appendChild(titleRow);

    if (!state.warnings.length) {
      const empty = document.createElement("div");
      empty.className = "center";
      empty.style.padding = "28px 0";
      empty.innerHTML = `
        <div style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:999px;background:rgba(34,197,94,0.15);margin-bottom:10px;">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </div>
        <p style="margin:0;font-weight:800;color:#16a34a;font-size:13px;">All Systems Normal</p>
        <p style="margin:6px 0 0;color:var(--muted-foreground);font-size:12px;">No warnings or alerts</p>
      `;
      warningsCard.body.appendChild(empty);
    } else {
      const wrap = document.createElement("div");
      wrap.className = "warning-wrap";
      state.warnings.forEach(w => wrap.appendChild(createWarningItem(w)));
      warningsCard.body.appendChild(wrap);
    }

    warningsSection.appendChild(warningsCard.node);

    // Time range buttons
    const btns = $$("[data-range]");
    btns.forEach((b) => {
      const r = b.getAttribute("data-range");
      const active = r === state.timeRange;
      b.classList.toggle("btn-outline", !active);
      b.classList.toggle("btn", true);

      // ensure single listener
      b.onclick = () => {
        state.timeRange = r;
        renderDashboardPage();
      };
    });

    // Custom range UI
  //  const customWrap = $("#customRangeWrap");
  //  customWrap.hidden = state.timeRange !== "custom";

  //  renderDateRangeLabel();
  //  wireDatePopover();

    // Transaction chart card
    const chartSlot = $("#transactionChartCard");
    chartSlot.innerHTML = "";
    const txCard = createCard(getChartTitle());

    const chartWrap = document.createElement("div");
    chartWrap.className = "chart-wrap";
    const canvas = document.createElement("canvas");
    canvas.id = "txChart";
    chartWrap.appendChild(canvas);
    txCard.body.appendChild(chartWrap);
    chartSlot.appendChild(txCard.node);

    renderTxChart(canvas, chartData);

    // Logs card
    const logsSlot = $("#logsCard");
    logsSlot.innerHTML = "";
    const logsCard = createCard("System Logs");

    // Title with icon
    const logsTitleRow = document.createElement("div");
    logsTitleRow.className = "row gap-8";
    const logsIcon = document.createElement("i");
    logsIcon.setAttribute("data-lucide", "alert-circle");
    logsIcon.className = "icon";
    logsTitleRow.append(logsIcon, document.createTextNode("System Logs"));
    $(".card-title", logsCard.node).textContent = "";
    $(".card-title", logsCard.node).appendChild(logsTitleRow);

    const scroll = document.createElement("div");
    scroll.className = "scroll";
    const list = document.createElement("div");
    list.style.display = "flex";
    list.style.flexDirection = "column";
    list.style.gap = "12px";

    state.logs.forEach((log) => list.appendChild(createLogItem(log)));
    scroll.appendChild(list);
    logsCard.body.appendChild(scroll);
    logsSlot.appendChild(logsCard.node);

    // Printing stats card (pie)
    const printSlot = $("#printingStatsCard");
    printSlot.innerHTML = "";
    const printCard = createCard("Print Type Distribution");

    const pieWrap = document.createElement("div");
    pieWrap.className = "chart-wrap pie";
    const pieCanvas = document.createElement("canvas");
    pieCanvas.id = "pieChart";
    pieWrap.appendChild(pieCanvas);

    const grid = document.createElement("div");
    grid.className = "print-grid";
    grid.innerHTML = `
      <div class="print-tile">
        <p class="print-num" style="color: var(--blue);">${fmtInt(stats.colorPages)}</p>
        <p class="print-label">Color Pages</p>
      </div>
      <div class="print-tile">
        <p class="print-num" style="color: var(--slate);">${fmtInt(stats.bwPages)}</p>
        <p class="print-label">B&W Pages</p>
      </div>
    `;

    printCard.body.append(pieWrap, grid);
    printSlot.appendChild(printCard.node);

    renderPieChart(pieCanvas, stats.colorPages, stats.bwPages);

    lucide.createIcons();
  }

  function renderTxChart(canvas, data) {
    const labels = data.map(d => d.date);
    const successful = data.map(d => d.successful);
    const failed = data.map(d => d.failed);

    if (state.txChart) {
      state.txChart.destroy();
      state.txChart = null;
    }

    const ctx = canvas.getContext("2d");

    // Stacked area approximation of Recharts AreaChart
    state.txChart = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Successful",
            data: successful,
            borderColor: getCssVar("--green"),
            backgroundColor: withAlpha(getCssVar("--green"), 0.6),
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            stack: "stack1",
          },
          {
            label: "Failed",
            data: failed,
            borderColor: getCssVar("--red"),
            backgroundColor: withAlpha(getCssVar("--red"), 0.6),
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            stack: "stack1",
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: true },
          tooltip: { enabled: true },
        },
        scales: {
          x: { grid: { display: true, borderDash: [3, 3] } },
          y: { beginAtZero: true, stacked: true, grid: { display: true, borderDash: [3, 3] } },
        },
      },
    });
  }

  function renderPieChart(canvas, colorPages, bwPages) {
  if (state.pieChart) {
    state.pieChart.destroy();
    state.pieChart = null;
  }

  const ctx = canvas.getContext("2d");

  // Make sure the plugin is registered
  Chart.register(ChartDataLabels);

  state.pieChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Color", "Black & White"],
      datasets: [{
        data: [colorPages, bwPages],
        backgroundColor: [getCssVar("--blue"), getCssVar("--slate")],
        borderWidth: 0,
      }],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        tooltip: { enabled: true },

        // ✅ Keep your smaller square legend
        legend: {
          display: true,
          position: "bottom",
          labels: {
            boxWidth: 10,        // square size
            boxHeight: 10,       // square size
            padding: 12,
            usePointStyle: false // keep it box (not circle)
          }
        },

        // ✅ Restore inside labels (NOT raw numbers), light + not bold
        datalabels: {
          display: true,
          formatter: (value, ctx) => {
            const data = ctx.chart.data.datasets[0].data;
            const total = data.reduce((a, b) => a + b, 0);
            const pct = total ? (value / total) * 100 : 0;
            const label = ctx.chart.data.labels[ctx.dataIndex] || "";
            return `${label}: ${pct.toFixed(0)}%`;
          },
          color: "rgba(255,255,255,0.85)", // light text
          font: {
            weight: "400", // not bold
            size: 12
          }
        },
      },
    },
  });
}


  function getCssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function withAlpha(hex, alpha) {
    // supports #RRGGBB only
    const h = hex.replace("#", "");
    if (h.length !== 6) return hex;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  // -----------------------------
  // Date range selector behavior
  // -----------------------------
  function renderDateRangeLabel() {
    const from = state.customDateRange.from;
    const to = state.customDateRange.to;
    const label = `${from.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })} - ${to.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })}`;
    $("#dateRangeLabel").textContent = label;
  }

  function wireDatePopover() {
    const btn = $("#dateRangeBtn");
    const pop = $("#datePopover");
    const fromInput = $("#fromDate");
    const toInput = $("#toDate");
    const err = $("#dateError");

    // Initialize inputs
    const toYMD = (d) => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    };

    fromInput.value = toYMD(state.customDateRange.from);
    toInput.value = toYMD(state.customDateRange.to);

    // toggle
    btn.onclick = () => {
      pop.hidden = !pop.hidden;
      err.textContent = "";
    };

    // click outside closes
    document.addEventListener("click", (e) => {
      if (state.timeRange !== "custom") return;
      const inside = pop.contains(e.target) || btn.contains(e.target);
      if (!inside) pop.hidden = true;
    }, { capture: true });

    // constraints (no future dates; to >= from)
    const today = new Date();
    const todayYMD = toYMD(today);
    fromInput.max = todayYMD;
    toInput.max = todayYMD;

    $("#applyRange").onclick = () => {
      const f = new Date(fromInput.value);
      const t = new Date(toInput.value);

      if (!fromInput.value || !toInput.value || Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) {
        err.textContent = "Please select both dates.";
        return;
      }
      if (t < f) {
        err.textContent = "To Date cannot be before From Date.";
        return;
      }
      if (t > today || f > today) {
        err.textContent = "Dates cannot be in the future.";
        return;
      }

      state.customDateRange = { from: f, to: t };
      pop.hidden = true;
      renderDashboardPage();
    };

    $("#cancelRange").onclick = () => {
      fromInput.value = toYMD(state.customDateRange.from);
      toInput.value = toYMD(state.customDateRange.to);
      err.textContent = "";
      pop.hidden = true;
      renderDateRangeLabel();
    };
  }

  // -----------------------------
  // Upload page rendering + behavior
  // -----------------------------
  function renderUploadPage() {
    // Upload card
    const uploadSlot = $("#uploadCard");
    uploadSlot.innerHTML = "";

    const uploadCard = createCard("Upload Document");

    const drop = document.createElement("div");
    drop.className = "upload-drop hover";
    drop.id = "dropzone";
    drop.innerHTML = `
      <i data-lucide="upload" class="icon" style="width:48px;height:48px;opacity:0.55;"></i>
      <h3>Drag and drop your file here</h3>
      <p>or click to browse</p>
      <input type="file" id="fileInput" hidden accept=".pdf,.docx,.xlsx,.pptx,.doc,.xls,.ppt" />
      <button class="btn" type="button" id="selectFileBtn">Select File</button>
      <div class="file-types">
        <span class="badge badge-secondary">PDF</span>
        <span class="badge badge-secondary">DOCX</span>
        <span class="badge badge-secondary">XLSX</span>
        <span class="badge badge-secondary">PPTX</span>
      </div>
    `;

    uploadCard.body.appendChild(drop);
    uploadSlot.appendChild(uploadCard.node);

    // Wire dropzone
    const fileInput = $("#fileInput");
    const selectBtn = $("#selectFileBtn");

    selectBtn.onclick = () => fileInput.click();

    fileInput.onchange = (e) => {
      const files = e.target.files;
      handleFileUpload(files);
      fileInput.value = "";
    };

    drop.addEventListener("dragover", (e) => {
      e.preventDefault();
      drop.classList.add("dragging");
    });
    drop.addEventListener("dragleave", (e) => {
      e.preventDefault();
      drop.classList.remove("dragging");
    });
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("dragging");
      handleFileUpload(e.dataTransfer.files);
    });

    drop.addEventListener("click", (e) => {
      // avoid click on button double-triggering
      if (e.target && (e.target.id === "selectFileBtn" || e.target.closest("#selectFileBtn"))) return;
      fileInput.click();
    });

    // Uploaded list
    const listSlot = $("#uploadedListCard");
    listSlot.innerHTML = "";

    const listCard = createCard(`Uploaded Files (${state.uploadedFiles.length})`);

    if (state.uploadedFiles.length === 0) {
      const empty = document.createElement("div");
      empty.className = "center";
      empty.style.padding = "28px 0";
      empty.innerHTML = `
        <i data-lucide="file-text" class="icon" style="width:48px;height:48px;opacity:0.55;"></i>
        <p class="muted" style="margin:10px 0 0;font-size:13px;">No files uploaded yet</p>
      `;
      listCard.body.appendChild(empty);
    } else {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.gap = "12px";

      state.uploadedFiles.forEach((file) => {
        wrap.appendChild(createUploadedFileRow(file, file.id === state.selectedFileId));
      });
      listCard.body.appendChild(wrap);
    }

    listSlot.appendChild(listCard.node);

    // QR card
    const qrSlot = $("#qrCard");
    qrSlot.innerHTML = "";

    const qrCard = createCard("QR Code");

    const selected = state.uploadedFiles.find(f => f.id === state.selectedFileId) || null;

    if (!selected) {
      const empty = document.createElement("div");
      empty.className = "center";
      empty.style.padding = "18px 0";
      empty.innerHTML = `
        <div class="qr-placeholder" style="margin-bottom:14px;">
          <i data-lucide="file-text" class="icon" style="width:64px;height:64px;opacity:0.55;"></i>
        </div>
        <p class="muted" style="margin:0;font-size:13px;">Select a file to view its QR code</p>
      `;
      qrCard.body.appendChild(empty);
    } else {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.gap = "14px";

      const qrBox = document.createElement("div");
      qrBox.className = "qr-box";
      const qrDiv = document.createElement("div");
      qrDiv.id = "qrCanvasMount";
      qrDiv.style.width = "100%";
      qrDiv.style.display = "grid";
      qrDiv.style.placeItems = "center";
      qrBox.appendChild(qrDiv);

      const fileInfo = document.createElement("div");
      fileInfo.className = "row gap-8";
      fileInfo.style.alignItems = "flex-start";
      fileInfo.innerHTML = `
        <i data-lucide="check-circle-2" class="icon" style="color:#16a34a;margin-top:2px;"></i>
        <div>
          <p style="margin:0;font-weight:800;font-size:13px;">${escapeHtml(selected.name)}</p>
          <p class="muted" style="margin:4px 0 0;font-size:12px;">File ID: ${escapeHtml(selected.id)}</p>
        </div>
      `;

      const dlBtn = document.createElement("button");
      dlBtn.className = "btn btn-outline";
      dlBtn.style.width = "100%";
      dlBtn.type = "button";
      dlBtn.innerHTML = `<i data-lucide="download" class="icon"></i> Download QR Code`;
      dlBtn.onclick = () => downloadQR(selected);

      const info = document.createElement("div");
      info.className = "info-box";
      info.innerHTML = `<strong>Instructions:</strong> Scan this QR code at the kiosk to access and print your document.`;

      wrap.append(qrBox, fileInfo, dlBtn, info);
      qrCard.body.appendChild(wrap);

      // Render QR
      renderQR(selected.qrCodeData);
    }

    qrSlot.appendChild(qrCard.node);

    lucide.createIcons();
  }

  function handleFileUpload(fileList) {
    if (!fileList || !fileList.length) return;

    const file = fileList[0];
    const dot = file.name.lastIndexOf(".");
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";

    if (!ALLOWED_TYPES.includes(file.type) && !ALLOWED_EXTENSIONS.includes(ext)) {
      toast("error", "Invalid file type", "Only PDF, DOCX, XLSX, and PPTX files are allowed.");
      return;
    }

    const fileId = `FILE-${Date.now()}-${Math.random().toString(36).slice(2, 11).toUpperCase()}`;
    const newFile = {
      id: fileId,
      name: file.name,
      size: file.size,
      type: file.type || ext,
      uploadDate: new Date(),
      qrCodeData: generateQRCodeData(fileId),
    };

    state.uploadedFiles = [newFile, ...state.uploadedFiles];
    state.selectedFileId = newFile.id;

    toast("success", "File uploaded successfully!", `${file.name} is ready for printing.`);
    renderUploadPage();
  }

  function renderQR(value) {
    const mount = $("#qrCanvasMount");
    if (!mount) return;
    mount.innerHTML = "";

    // qrcodejs creates a canvas inside mount
    state.qr = new QRCode(mount, {
      text: value,
      width: 256,
      height: 256,
      correctLevel: QRCode.CorrectLevel.H,
    });

    // Make it scale to container
    const canvas = mount.querySelector("canvas");
    if (canvas) {
      canvas.style.width = "100%";
      canvas.style.height = "auto";
      canvas.style.maxWidth = "256px";
    }
  }

  function downloadQR(file) {
    const mount = $("#qrCanvasMount");
    const canvas = mount ? mount.querySelector("canvas") : null;
    if (!canvas) return;

    const a = document.createElement("a");
    a.download = `QR-${file.name}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  // -----------------------------
  // Header clock
  // -----------------------------
  function tickHeaderClock() {
    const now = new Date();
    $("#headerDate").textContent = formatDateLong(now);
    $("#headerTime").textContent = formatTimeLong(now);
  }

  // -----------------------------
  // Boot
  // -----------------------------
  document.addEventListener("DOMContentLoaded", () => {
    tickHeaderClock();
    setInterval(tickHeaderClock, 1000);

    // initial route
    setRoute(getHashRoute());

    // Render once for whichever route
    if (state.route === "/upload") {
      renderUploadPage();
    } else {
      renderDashboardPage();
    }

    lucide.createIcons();
  });
})();
