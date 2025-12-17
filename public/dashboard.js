const state = {
  apiKey: localStorage.getItem("adminApiKey") || "",
  status: "pending",
  submissions: [],
  filtered: [],
  catalog: [],
  catalogFiltered: [],
  catalogMeta: {},
  apiKeys: [],
  categories: [],
  trendyCategories: [],
  interval: null,
  apiMode: "form",
};

const els = {
  tokenInput: document.getElementById("token-input"),
  saveAuth: document.getElementById("save-auth"),
  clearAuth: document.getElementById("clear-auth"),
  tokenStatus: document.getElementById("token-status"),
  toggleToken: document.getElementById("toggle-token"),
  statusFilter: document.getElementById("status-filter"),
  searchInput: document.getElementById("search-input"),
  sortSelect: document.getElementById("sort-select"),
  submissionList: document.getElementById("submission-list"),
  refreshList: document.getElementById("refresh-list"),
  refreshAll: document.getElementById("refresh-all"),
  exportJson: document.getElementById("export-json"),
  statTotal: document.getElementById("stat-total"),
  statPending: document.getElementById("stat-pending"),
  statApproved: document.getElementById("stat-approved"),
  statRejected: document.getElementById("stat-rejected"),
  lastSync: document.getElementById("last-sync"),
  toast: document.getElementById("toast"),
  drawer: document.getElementById("detail-drawer"),
  closeDrawer: document.getElementById("close-drawer"),
  detailTitle: document.getElementById("detail-title"),
  detailSubtitle: document.getElementById("detail-subtitle"),
  detailStatus: document.getElementById("detail-status"),
  detailSubmitted: document.getElementById("detail-submitted"),
  detailReviewer: document.getElementById("detail-reviewer"),
  detailReason: document.getElementById("detail-reason"),
  detailNotes: document.getElementById("detail-notes"),
  detailLink: document.getElementById("detail-link"),
  detailCategory: document.getElementById("detail-category"),
  detailAuth: document.getElementById("detail-auth"),
  detailHttps: document.getElementById("detail-https"),
  detailCors: document.getElementById("detail-cors"),
  detailPricing: document.getElementById("detail-pricing"),
  detailRate: document.getElementById("detail-rate"),
  drawerApprove: document.getElementById("drawer-approve"),
  drawerReject: document.getElementById("drawer-reject"),
  drawerDelete: document.getElementById("drawer-delete"),
  healthStatus: document.getElementById("health-status"),
  checkHealth: document.getElementById("check-health"),
  activityFeed: document.getElementById("activity-feed"),
  envLabel: document.getElementById("env-label"),
  actionApproveSelected: document.getElementById("action-approve-selected"),
  actionRejectSelected: document.getElementById("action-reject-selected"),
  actionClearFilters: document.getElementById("action-clear-filters"),
  actionOpenHealth: document.getElementById("action-open-health"),
  catalogSync: document.getElementById("catalog-sync"),
  apiSourceFilter: document.getElementById("api-source-filter"),
  apiSearchInput: document.getElementById("api-search-input"),
  apiRefresh: document.getElementById("api-refresh"),
  apiAddBtn: document.getElementById("api-add-btn"),
  apiTableBody: document.getElementById("api-table-body"),
  apiModal: document.getElementById("api-modal"),
  apiModalClose: document.getElementById("api-modal-close"),
  apiModalTitle: document.getElementById("api-modal-title"),
  apiForm: document.getElementById("api-form"),
  apiId: document.getElementById("api-id"),
  apiName: document.getElementById("api-name"),
  apiCategory: document.getElementById("api-category"),
  apiLink: document.getElementById("api-link"),
  apiDocs: document.getElementById("api-docs"),
  apiAuth: document.getElementById("api-auth"),
  apiHttps: document.getElementById("api-https"),
  apiCors: document.getElementById("api-cors"),
  apiType: document.getElementById("api-type"),
  apiPricing: document.getElementById("api-pricing"),
  apiRate: document.getElementById("api-rate"),
  apiDescription: document.getElementById("api-description"),
  apiFormGrid: document.getElementById("api-form-grid"),
  apiModeForm: document.getElementById("api-mode-form"),
  apiModeJson: document.getElementById("api-mode-json"),
  apiModeHint: document.getElementById("api-mode-hint"),
  apiJsonBlock: document.getElementById("api-json-block"),
  apiJson: document.getElementById("api-json"),
  apiJsonStatus: document.getElementById("api-json-status"),
  apiCancel: document.getElementById("api-cancel"),
  keyModal: document.getElementById("key-modal"),
  keyModalClose: document.getElementById("key-modal-close"),
  keyForm: document.getElementById("key-form"),
  keyName: document.getElementById("key-name"),
  keyModalCancel: document.getElementById("key-modal-cancel"),
  createKeyBtn: document.getElementById("create-key-btn"),
  apiKeysContainer: document.getElementById("api-keys-container"),
  apiKeysTableBody: document.getElementById("api-keys-table-body"),
  trendyChips: document.getElementById("trendy-chips"),
  trendyClear: document.getElementById("trendy-clear"),
  trendyRefresh: document.getElementById("trendy-refresh"),
};

function authFetch(url, options = {}) {
  if (!state.apiKey) {
    throw new Error("API key required");
  }
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${state.apiKey}`,
  };
  return fetch(url, { ...options, headers });
}

async function fetchApiMetadata(url) {
  if (!url || state.catalogMeta[url]) return state.catalogMeta[url];
  try {
    // Use server-side proxy to avoid CORS issues
    const proxyUrl = `/metadata?url=${encodeURIComponent(url)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(proxyUrl, { signal: controller.signal });
    clearTimeout(timeout);
    const data = await res.json();

    const meta = {
      title: data.title || "API",
      favicon: data.favicon,
      statusCode: 200,
      alive: !data.error,
      error: data.error,
    };
    state.catalogMeta[url] = meta;
    return meta;
  } catch (e) {
    const meta = {
      title: "Loading...",
      statusCode: null,
      alive: false,
      error: e.message,
      favicon: null,
    };
    state.catalogMeta[url] = meta;
    return meta;
  }
}

function init() {
  els.tokenInput.value = state.apiKey;
  els.statusFilter.value = state.status;
  updateTokenStatus();
  setEnvLabel();
  wireEvents();
  fetchStats();
  fetchHealth();
  fetchCategories();
  if (state.apiKey) {
    fetchSubmissions();
    fetchCatalog();
    fetchApiKeys();
    fetchTrendyCategories();
  }
}

function setEnvLabel() {
  const host = window.location.hostname;
  if (host.includes("localhost") || host === "127.0.0.1") {
    els.envLabel.textContent = "Local";
  } else if (host.includes("vercel")) {
    els.envLabel.textContent = "Preview";
  } else {
    els.envLabel.textContent = "Live";
  }
}

function wireEvents() {
  els.saveAuth?.addEventListener("click", saveAuth);
  els.clearAuth?.addEventListener("click", clearAuth);
  els.toggleToken?.addEventListener("click", toggleTokenVisibility);
  els.statusFilter?.addEventListener("change", (e) => {
    state.status = e.target.value;
    fetchSubmissions();
  });
  els.searchInput?.addEventListener("input", applyFilters);
  els.sortSelect?.addEventListener("change", applyFilters);
  els.refreshList?.addEventListener("click", fetchSubmissions);
  els.refreshAll?.addEventListener("click", () => {
    fetchStats();
    fetchSubmissions();
    fetchCatalog();
  });
  els.exportJson?.addEventListener("click", exportJson);
  els.submissionList?.addEventListener("click", handleTableClick);
  els.closeDrawer?.addEventListener("click", () => toggleDrawer(false));
  els.drawerApprove?.addEventListener("click", () => drawerAction("approve"));
  els.drawerReject?.addEventListener("click", () => drawerAction("reject"));
  els.drawerDelete?.addEventListener("click", () => drawerAction("delete"));
  els.checkHealth?.addEventListener("click", fetchHealth);
  els.actionApproveSelected?.addEventListener("click", bulkApprove);
  els.actionRejectSelected?.addEventListener("click", bulkReject);
  els.actionClearFilters?.addEventListener("click", clearFilters);
  els.actionOpenHealth?.addEventListener("click", () =>
    window.open("/health", "_blank")
  );
  els.apiRefresh?.addEventListener("click", fetchCatalog);
  els.apiAddBtn?.addEventListener("click", () => openApiModal());
  els.apiSourceFilter?.addEventListener("change", applyCatalogFilters);
  els.apiSearchInput?.addEventListener("input", applyCatalogFilters);
  els.apiTableBody?.addEventListener("click", handleCatalogClick);
  els.apiModalClose?.addEventListener("click", closeApiModal);
  els.apiCancel?.addEventListener("click", closeApiModal);
  els.apiForm?.addEventListener("submit", submitApiForm);
  els.apiModeForm?.addEventListener("click", () => setApiMode("form"));
  els.apiModeJson?.addEventListener("click", () => setApiMode("json"));
  els.apiJson?.addEventListener("input", debounce(validateJsonInput, 250));

  // Categories event listeners
  document
    .getElementById("category-refresh")
    ?.addEventListener("click", fetchCategories);
  document
    .getElementById("category-search-input")
    ?.addEventListener("input", renderCategories);
  document
    .getElementById("category-sort-select")
    ?.addEventListener("change", renderCategories);

  // Trendy categories actions
  els.trendyClear?.addEventListener("click", clearTrendyCategories);
  els.trendyRefresh?.addEventListener("click", () => {
    fetchTrendyCategories();
  });
  els.trendyChips?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-category]");
    if (!btn) return;
    toggleTrendyCategory(btn.dataset.category);
  });

  // API Key Management event listeners
  els.createKeyBtn?.addEventListener("click", openKeyModal);
  els.keyModalClose?.addEventListener("click", closeKeyModal);
  els.keyModalCancel?.addEventListener("click", closeKeyModal);
  els.keyForm?.addEventListener("submit", createApiKey);

  // Handle wildcard scope toggle
  const scopeAllCheckbox = document.getElementById("scope-all");
  const scopeCheckboxes = document.querySelectorAll(
    'input[name="scope"]:not(#scope-all)'
  );
  if (scopeAllCheckbox) {
    scopeAllCheckbox.addEventListener("change", (e) => {
      if (e.target.checked) {
        // Disable all other checkboxes
        scopeCheckboxes.forEach((cb) => {
          cb.checked = false;
          cb.disabled = true;
        });
      } else {
        // Re-enable all checkboxes
        scopeCheckboxes.forEach((cb) => {
          cb.disabled = false;
        });
      }
    });
    // Also handle individual scope changes to uncheck wildcard
    scopeCheckboxes.forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked && scopeAllCheckbox.checked) {
          scopeAllCheckbox.checked = false;
        }
      });
    });
  }
}

function saveAuth() {
  const apiKey = els.tokenInput.value.trim();
  state.apiKey = apiKey;
  localStorage.setItem("adminApiKey", apiKey);
  updateTokenStatus();
  if (apiKey) {
    showToast("API key saved. Fetching dashboard data...");
    fetchApiKeys();
    fetchSubmissions();
    fetchCatalog();
  } else {
    showToast("API key required", "error");
  }
}

function clearAuth() {
  state.apiKey = "";
  els.tokenInput.value = "";
  localStorage.removeItem("adminApiKey");
  updateTokenStatus();
  showToast("API key cleared");
}

function toggleTokenVisibility() {
  const type = els.tokenInput.type;
  els.tokenInput.type = type === "password" ? "text" : "password";
  els.toggleToken.textContent =
    els.tokenInput.type === "password" ? "Show" : "Hide";
}

function updateTokenStatus() {
  const container = document.getElementById("api-keys-container");
  if (state.apiKey) {
    els.tokenStatus.textContent = "Connected";
    els.tokenStatus.style.color = "#22d3ee";
    if (container) container.style.display = "block";
  } else {
    els.tokenStatus.textContent = "Disconnected";
    els.tokenStatus.style.color = "#fbbf24";
    if (container) container.style.display = "none";
  }
}

async function fetchStats() {
  try {
    // Fetch comprehensive stats
    const res = await fetch("/stats/comprehensive");
    if (!res.ok) throw new Error("Failed to fetch stats");
    const data = await res.json();

    if (data.success && data.data) {
      state.comprehensiveStats = data.data;

      // Update basic submission stats
      const submission = data.data.submissions;
      els.statPending.textContent = submission.pending;
      els.statApproved.textContent = submission.approved;
      els.statRejected.textContent = submission.rejected;
      els.statTotal.textContent = submission.total;

      // Render comprehensive stats if page exists
      renderComprehensiveStats(data.data);
    }
  } catch (err) {
    console.error("Failed to fetch stats:", err);
    showToast(err.message, "error");
  }
}

function renderComprehensiveStats(statsData) {
  const statsContainer = document.getElementById("page-stats");
  if (!statsContainer) return;

  const html = `
    <section class="panel glass">
      <div class="panel-head">
        <div>
          <p class="eyebrow">Overview</p>
          <h2>Statistics & Activity</h2>
          <p class="muted">Comprehensive dashboard statistics and system information.</p>
        </div>
      </div>

      <!-- Quick Stats Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 30px 0;">
        <!-- Submissions Stats -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">Total Submissions</p>
          <p style="margin: 0; font-size: 2rem; font-weight: 600;">${
            statsData.submissions.total
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>✓ ${statsData.submissions.approved} approved</div>
            <div>⏳ ${statsData.submissions.pending} pending</div>
            <div>✕ ${statsData.submissions.rejected} rejected</div>
          </div>
        </div>

        <!-- APIs Stats -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">Total APIs</p>
          <p style="margin: 0; font-size: 2rem; font-weight: 600;">${
            statsData.apis.withManual || statsData.apis.total
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>📊 ${statsData.apis.total} scraped</div>
            <div>➕ ${statsData.apis.manual || 0} manual</div>
            <div>📁 ${statsData.apis.categories} categories</div>
          </div>
        </div>

        <!-- Last Scrape -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">Last Scrape</p>
          <p style="margin: 0; font-size: 1.5rem; font-weight: 600;">${
            statsData.scrape.lastScrapeTime || "Never"
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>Total scrapes: ${statsData.scrape.scrapeCount}</div>
            <div style="margin-top: 4px; word-break: break-word;">${
              statsData.scrape.lastScrapeTimestamp || "—"
            }</div>
          </div>
        </div>

        <!-- API Keys Stats -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">API Keys</p>
          <p style="margin: 0; font-size: 2rem; font-weight: 600;">${
            statsData.apiKeys.total
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>🔑 ${statsData.apiKeys.active} active</div>
            <div>❌ ${statsData.apiKeys.inactive} inactive</div>
            <div>📍 ${statsData.apiKeys.recentlyUsed} used today</div>
          </div>
        </div>

        <!-- Exports Stats -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">Exports</p>
          <p style="margin: 0; font-size: 2rem; font-weight: 600;">${
            statsData.exports.totalExports
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>Latest: ${statsData.exports.latestExport || "—"}</div>
          </div>
        </div>

        <!-- System Stats -->
        <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
          <p class="muted" style="margin: 0 0 10px;">System</p>
          <p style="margin: 0; font-size: 1.2rem; font-weight: 600;">${
            statsData.system.platform
          }</p>
          <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
            <div>Node: ${statsData.system.nodeVersion}</div>
            <div>Memory: ${statsData.system.memoryUsage.heapUsed}/${
    statsData.system.memoryUsage.heapTotal
  } MB</div>
            <div>Uptime: ${formatUptime(statsData.system.uptime)}</div>
          </div>
        </div>
      </div>

      <!-- Recent Exports -->
      <div style="margin-top: 40px;">
        <h3 style="margin: 0 0 15px; color: rgba(255,255,255,0.9);">Recent Exports</h3>
        <div style="display: grid; gap: 10px;">
          ${statsData.exports.exportDirs
            .map(
              (exp) => `
            <div style="padding: 12px; background: rgba(59,130,246,0.1); border-left: 3px solid rgba(59,130,246,0.5); border-radius: 4px;">
              <div style="font-weight: 600; color: rgba(255,255,255,0.9);">${exp.name}</div>
              <div style="font-size: 0.85rem; color: rgba(255,255,255,0.6); margin-top: 4px;">${exp.time}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <!-- Request Analytics -->
      <div style="margin-top: 40px;">
        <h3 style="margin: 0 0 15px; color: rgba(255,255,255,0.9);">Request Analytics</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
          <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
            <p class="muted" style="margin: 0 0 10px;">Total Requests</p>
            <p style="margin: 0; font-size: 2rem; font-weight: 600;">${
              statsData.requests.totalRequests || 0
            }</p>
            <div style="margin-top: 12px; font-size: 0.85rem; color: rgba(255,255,255,0.5);">
              <div>Last 24h: ${statsData.requests.last24hRequests || 0}</div>
              <div>Error rate: ${statsData.requests.errorRate}%</div>
            </div>
          </div>

          <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
            <p class="muted" style="margin: 0 0 10px;">HTTP Methods</p>
            <div style="margin-top: 12px; font-size: 0.9rem; color: rgba(255,255,255,0.8);">
              ${Object.entries(statsData.requests.byMethod || {})
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(
                  ([method, count]) =>
                    `<div>${method}: <strong>${count}</strong></div>`
                )
                .join("")}
            </div>
          </div>

          <div class="stat-card glass" style="padding: 20px; border-radius: 8px;">
            <p class="muted" style="margin: 0 0 10px;">Status Codes</p>
            <div style="margin-top: 12px; font-size: 0.9rem; color: rgba(255,255,255,0.8);">
              ${Object.entries(statsData.requests.byStatus || {})
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(([status, count]) => {
                  const color =
                    status < 300
                      ? "rgba(34, 197, 94, 0.8)"
                      : status < 400
                      ? "rgba(248, 113, 113, 0.8)"
                      : "rgba(239, 68, 68, 0.8)";
                  return `<div style="color: ${color};">${status}: <strong>${count}</strong></div>`;
                })
                .join("")}
            </div>
          </div>
        </div>

        <!-- Performance Metrics -->
        <div style="margin-top: 25px; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 15px;">
          <div class="stat-card glass" style="padding: 18px; border-radius: 8px; background: linear-gradient(135deg, rgba(59,130,246,0.1), rgba(147,51,234,0.05));">
            <p class="muted" style="margin: 0 0 8px; font-size: 0.85rem;">⚡ Avg Response Time</p>
            <p style="margin: 0; font-size: 1.8rem; font-weight: 600; color: rgba(59,130,246,0.9);">${
              statsData.requests.avgResponseTime || 0
            }ms</p>
          </div>
          
          <div class="stat-card glass" style="padding: 18px; border-radius: 8px; background: linear-gradient(135deg, rgba(34,197,94,0.1), rgba(16,185,129,0.05));">
            <p class="muted" style="margin: 0 0 8px; font-size: 0.85rem;">✅ Success Rate</p>
            <p style="margin: 0; font-size: 1.8rem; font-weight: 600; color: rgba(34,197,94,0.9);">${
              statsData.requests.successRate || 0
            }%</p>
          </div>
          
          <div class="stat-card glass" style="padding: 18px; border-radius: 8px; background: linear-gradient(135deg, rgba(168,85,247,0.1), rgba(192,132,252,0.05));">
            <p class="muted" style="margin: 0 0 8px; font-size: 0.85rem;">📊 Data Transferred</p>
            <p style="margin: 0; font-size: 1.8rem; font-weight: 600; color: rgba(168,85,247,0.9);">${
              statsData.requests.totalDataTransferred || "0 B"
            }</p>
          </div>
          
          <div class="stat-card glass" style="padding: 18px; border-radius: 8px; background: linear-gradient(135deg, rgba(245,158,11,0.1), rgba(251,191,36,0.05));">
            <p class="muted" style="margin: 0 0 8px; font-size: 0.85rem;">🌍 Unique IPs</p>
            <p style="margin: 0; font-size: 1.8rem; font-weight: 600; color: rgba(245,158,11,0.9);">${
              statsData.requests.uniqueIPs || 0
            }</p>
          </div>
        </div>

        <!-- Performance Analysis -->
        ${
          statsData.requests.slowestEndpoints &&
          statsData.requests.slowestEndpoints.length > 0
            ? `
        <div style="margin-top: 25px;">
          <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">🐌 Slowest Endpoints</h4>
          <div style="display: grid; gap: 8px;">
            ${statsData.requests.slowestEndpoints
              .map(
                (ep) => `
              <div style="padding: 10px 12px; background: rgba(239,68,68,0.08); border-left: 2px solid rgba(239,68,68,0.4); border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-family: var(--mono); font-size: 0.85rem; color: rgba(255,255,255,0.8);">${ep.endpoint}</span>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <span style="background: rgba(239,68,68,0.2); padding: 4px 8px; border-radius: 4px; font-weight: 600; color: rgba(239,68,68,0.9); font-size: 0.85rem;">${ep.avgDuration}ms avg</span>
                  <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">${ep.count} req</span>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }

        ${
          statsData.requests.fastestEndpoints &&
          statsData.requests.fastestEndpoints.length > 0
            ? `
        <div style="margin-top: 20px;">
          <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">🚀 Fastest Endpoints</h4>
          <div style="display: grid; gap: 8px;">
            ${statsData.requests.fastestEndpoints
              .map(
                (ep) => `
              <div style="padding: 10px 12px; background: rgba(34,197,94,0.08); border-left: 2px solid rgba(34,197,94,0.4); border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-family: var(--mono); font-size: 0.85rem; color: rgba(255,255,255,0.8);">${ep.endpoint}</span>
                <div style="display: flex; gap: 8px; align-items: center;">
                  <span style="background: rgba(34,197,94,0.2); padding: 4px 8px; border-radius: 4px; font-weight: 600; color: rgba(34,197,94,0.9); font-size: 0.85rem;">${ep.avgDuration}ms avg</span>
                  <span style="color: rgba(255,255,255,0.5); font-size: 0.8rem;">${ep.count} req</span>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }

        <!-- Peak Hours & User Agents -->
        ${
          statsData.requests.peakHours &&
          statsData.requests.peakHours.length > 0
            ? `
        <div style="margin-top: 25px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div>
            <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">🕐 Peak Activity Hours</h4>
            <div style="padding: 15px; background: rgba(34,211,238,0.08); border-radius: 6px; border-left: 3px solid rgba(34,211,238,0.6);">
              <div style="font-size: 1.2rem; font-weight: 600; color: rgba(34,211,238,0.9);">${statsData.requests.peakHours.join(
                ", "
              )}</div>
              <div style="font-size: 0.85rem; color: rgba(255,255,255,0.6); margin-top: 4px;">Highest traffic periods (last 24h)</div>
            </div>
          </div>

          <div>
            <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">📱 Top User Agents</h4>
            <div style="display: grid; gap: 6px;">
              ${
                statsData.requests.topUserAgents &&
                statsData.requests.topUserAgents
                  .slice(0, 3)
                  .map(
                    (ua) => `
                <div style="padding: 8px 10px; background: rgba(168,85,247,0.08); border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                  <span style="font-size: 0.8rem; color: rgba(255,255,255,0.7); font-family: var(--mono);">${ua.userAgent}</span>
                  <span style="background: rgba(168,85,247,0.2); padding: 2px 6px; border-radius: 3px; font-weight: 600; color: rgba(168,85,247,0.9); font-size: 0.75rem;">${ua.count}</span>
                </div>
              `
                  )
                  .join("")
              }
            </div>
          </div>
        </div>
        `
            : ""
        }

        <!-- Top Endpoints -->
        ${
          statsData.requests.topEndpoints &&
          statsData.requests.topEndpoints.length > 0
            ? `
        <div style="margin-top: 20px;">
          <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">🔥 Top Endpoints</h4>
          <div style="display: grid; gap: 8px;">
            ${statsData.requests.topEndpoints
              .map(
                (ep) => `
              <div style="padding: 10px 12px; background: rgba(34, 211, 238, 0.08); border-left: 2px solid rgba(34, 211, 238, 0.4); border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-family: var(--mono); font-size: 0.9rem; color: rgba(255,255,255,0.8);">${ep.endpoint}</span>
                <span style="background: rgba(34, 211, 238, 0.2); padding: 4px 8px; border-radius: 4px; font-weight: 600; color: rgba(34, 211, 238, 0.9);">${ep.count}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }

        <!-- Recent Requests with Expandable Details -->
        ${
          statsData.requests.recentRequests &&
          statsData.requests.recentRequests.length > 0
            ? `
        <div style="margin-top: 25px;">
          <h4 style="margin: 0 0 12px; color: rgba(255,255,255,0.8); font-size: 0.95rem;">Recent Requests</h4>
          <div style="display: grid; gap: 8px; max-height: 600px; overflow-y: auto;">
            ${statsData.requests.recentRequests
              .map(
                (req, idx) => `
              <div class="request-item" data-index="${idx}" style="background: rgba(15,23,42,0.9); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; overflow: hidden; transition: all 0.3s ease;">
                <div class="request-header" onclick="toggleRequestDetails(this)" style="padding: 12px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; background: linear-gradient(135deg, rgba(34,211,238,0.1), rgba(14,165,233,0.05));">
                  <div style="display: flex; gap: 12px; align-items: center; flex: 1;">
                    <span style="font-family: var(--mono); font-size: 0.75rem; background: rgba(34,211,238,0.2); padding: 2px 6px; border-radius: 3px; color: rgba(34,211,238,0.9); font-weight: 600;">${
                      req.method
                    }</span>
                    <span style="font-family: var(--mono); font-size: 0.85rem; color: rgba(255,255,255,0.7);">${
                      req.endpoint
                    }</span>
                    <span style="background: ${
                      req.status < 300
                        ? "rgba(34,197,94,0.2)"
                        : req.status < 400
                        ? "rgba(248,113,113,0.2)"
                        : "rgba(239,68,68,0.2)"
                    }; color: ${
                  req.status < 300
                    ? "rgba(34,197,94,0.9)"
                    : req.status < 400
                    ? "rgba(248,113,113,0.9)"
                    : "rgba(239,68,68,0.9)"
                }; padding: 2px 6px; border-radius: 3px; font-size: 0.75rem; font-weight: 600;">${
                  req.status
                }</span>
                  </div>
                  <div style="display: flex; gap: 8px; align-items: center; color: rgba(255,255,255,0.5); font-size: 0.8rem;">
                    <span>${req.duration}ms</span>
                    <span style="transform: rotate(0deg); transition: transform 0.3s ease;" class="expand-arrow">▼</span>
                  </div>
                </div>
                <div class="request-details" style="display: none; padding: 12px; background: rgba(0,0,0,0.3); border-top: 1px solid rgba(255,255,255,0.05); color: rgba(255,255,255,0.7); font-size: 0.85rem; font-family: var(--mono); line-height: 1.6;">
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 12px;">
                    <div>
                      <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">Timestamp</div>
                      <div>${new Date(req.timestamp).toLocaleString()}</div>
                    </div>
                    <div>
                      <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">IP Address</div>
                      <div>${req.ip}</div>
                    </div>
                  </div>
                  
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 12px;">
                    <div>
                      <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">Duration</div>
                      <div>${req.duration}ms</div>
                    </div>
                    <div>
                      <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">User Agent</div>
                      <div style="word-break: break-all; font-size: 0.8rem;">${
                        req.userAgent
                          ? req.userAgent.substring(0, 100) +
                            (req.userAgent.length > 100 ? "..." : "")
                          : "N/A"
                      }</div>
                    </div>
                  </div>

                  ${
                    req.query && Object.keys(req.query).length > 0
                      ? `<div style="margin-bottom: 12px;">
                        <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">Query Parameters</div>
                        <div style="background: rgba(0,0,0,0.2); padding: 8px; border-radius: 3px; word-break: break-all;">${JSON.stringify(
                          req.query,
                          null,
                          2
                        )}</div>
                      </div>`
                      : ""
                  }

                  ${
                    req.headers && Object.keys(req.headers).length > 0
                      ? `<div style="margin-bottom: 12px;">
                        <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">Request Headers</div>
                        <div style="background: rgba(0,0,0,0.2); padding: 8px; border-radius: 3px; max-height: 150px; overflow-y: auto; font-size: 0.8rem; word-break: break-all;">${Object.entries(
                          req.headers
                        )
                          .map(
                            ([key, val]) =>
                              `<div><span style="color: rgba(34,211,238,0.8);">${key}:</span> ${
                                typeof val === "string"
                                  ? val.substring(0, 80)
                                  : JSON.stringify(val)
                              }</div>`
                          )
                          .join("")}</div>
                      </div>`
                      : ""
                  }

                  ${
                    req.requestBody
                      ? `<div style="margin-bottom: 12px;">
                        <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">📤 Request Body</div>
                        <div style="background: rgba(0,0,0,0.2); padding: 8px; border-radius: 3px; max-height: 150px; overflow-y: auto; word-break: break-all;">${
                          typeof req.requestBody === "string"
                            ? req.requestBody.substring(0, 500)
                            : JSON.stringify(
                                req.requestBody,
                                null,
                                2
                              ).substring(0, 500)
                        }</div>
                      </div>`
                      : ""
                  }

                  ${
                    req.responseBody
                      ? `<div style="margin-bottom: 12px;">
                        <div style="color: rgba(255,255,255,0.5); font-size: 0.75rem; margin-bottom: 4px; font-weight: 600;">📥 Response Body</div>
                        <div style="background: rgba(34,197,94,0.08); padding: 8px; border-radius: 3px; max-height: 200px; overflow-y: auto; word-break: break-all; border-left: 2px solid rgba(34,197,94,0.4);">${
                          typeof req.responseBody === "string"
                            ? req.responseBody
                            : JSON.stringify(
                                req.responseBody,
                                null,
                                2
                              ).substring(0, 1000)
                        }</div>
                        <div style="margin-top: 6px; font-size: 0.75rem; color: rgba(255,255,255,0.5);">
                          <span style="margin-right: 12px;">📦 Size: ${
                            req.responseSize || "0 B"
                          }</span>
                          <span>📄 Type: ${req.contentType || "unknown"}</span>
                        </div>
                      </div>`
                      : ""
                  }
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }
      </div>

      <!-- File Explorer -->
      <div style="margin-top: 40px;">
        <h3 style="margin: 0 0 15px; color: rgba(255,255,255,0.9);">File Storage</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
          ${["exportFolder", "dataFolder", "submissionsFolder"]
            .map(
              (folder) => `
            <div style="background: rgba(15,23,42,0.8); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 15px; max-height: 400px; overflow-y: auto;">
              <div style="font-weight: 600; margin-bottom: 10px; color: rgba(59,130,246,1);">📁 ${
                folder === "exportFolder"
                  ? "Export"
                  : folder === "dataFolder"
                  ? "Data"
                  : "Submissions"
              }</div>
              <div style="font-size: 0.85rem;">
                ${renderFileTree(statsData.files[folder])}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;

  statsContainer.innerHTML = html;
}

function renderFileTree(tree, indent = 0, folderPath = "") {
  if (!tree) return '<div style="color: rgba(255,255,255,0.5);">—</div>';

  const indentStyle = `margin-left: ${indent * 12}px`;
  let html = "";

  if (tree.children && tree.children.length > 0) {
    tree.children.slice(0, 20).forEach((child) => {
      const currentPath = folderPath
        ? `${folderPath}/${child.name}`
        : child.name;
      if (child.type === "file") {
        html += `<div style="${indentStyle}; color: rgba(255,255,255,0.7); margin: 4px 0; display: flex; align-items: center; justify-content: space-between; gap: 10px;">
          <span>📄 ${child.name} <span style="color: rgba(255,255,255,0.4);">(${
          child.sizeFormatted
        })</span></span>
          <button class="btn ghost" style="padding: 4px 12px; font-size: 12px;" onclick="window.openFileViewer('${currentPath.replace(
            /'/g,
            "\\'"
          )}')">View</button>
        </div>`;
      } else {
        html += `<div style="${indentStyle}; color: rgba(255,255,255,0.8); margin: 6px 0; font-weight: 500;">
          📂 ${child.name}
        </div>`;
        if (child.children && child.children.length > 0) {
          html += renderFileTree(child, indent + 1, currentPath);
        }
      }
    });
  }

  return (
    html || '<div style="color: rgba(255,255,255,0.4);">Empty folder</div>'
  );
}

function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

async function fetchHealth() {
  try {
    const res = await fetch("/health");
    const ok = res.ok;
    els.healthStatus.textContent = ok ? "Health: OK" : "Health: down";
    els.healthStatus.style.color = ok ? "#22c55e" : "#ef4444";
  } catch (err) {
    els.healthStatus.textContent = "Health: unavailable";
    els.healthStatus.style.color = "#ef4444";
  }
}

async function fetchSubmissions() {
  if (!state.apiKey) {
    renderEmpty("Provide your admin API key to load submissions.");
    return;
  }

  setLoading(true);
  try {
    const res = await authFetch(`/admin/submissions?status=${state.status}`);

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(err.message || "Failed to fetch submissions");
    }

    const data = await res.json();
    state.submissions = data.data || [];
    applyFilters();
    stampSync();
    logActivity(
      `Fetched ${state.submissions.length} submissions (${state.status}).`
    );
  } catch (err) {
    showToast(err.message, "error");
    renderEmpty(err.message);
  } finally {
    setLoading(false);
  }
}

function applyFilters() {
  const query = els.searchInput.value.trim().toLowerCase();
  const sort = els.sortSelect.value;

  state.filtered = state.submissions.filter((item) => {
    if (!query) return true;
    const haystack = [
      item.api?.name,
      item.api?.description,
      item.api?.category,
      item.notes,
      item.submitterName,
      item.submitterEmail,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });

  state.filtered.sort((a, b) => {
    switch (sort) {
      case "submittedAt-asc":
        return new Date(a.submittedAt) - new Date(b.submittedAt);
      case "submittedAt-desc":
        return new Date(b.submittedAt) - new Date(a.submittedAt);
      case "name-asc":
        return (a.api?.name || "").localeCompare(b.api?.name || "");
      case "name-desc":
        return (b.api?.name || "").localeCompare(a.api?.name || "");
      default:
        return 0;
    }
  });

  renderList();
}

function renderList() {
  if (!state.filtered.length) {
    renderEmpty("No submissions match the current filters.");
    return;
  }

  els.submissionList.innerHTML = state.filtered
    .map((item) => {
      const statusClass = item.status || "pending";
      return `<div class="table-row" data-id="${item.id}">
        <div class="mono">${item.id}</div>
        <div>
          <div class="row-title">${item.api?.name || "Unnamed"}</div>
          <div class="muted">${item.api?.category || ""}</div>
        </div>
        <div>
          <div class="muted">${item.submitterName || "Anonymous"}</div>
          <div class="muted">${item.submitterEmail || ""}</div>
        </div>
        <div><span class="badge ${statusClass}"><span class="status-dot ${statusClass}"></span>${
        item.status
      }</span></div>
        <div class="muted">${formatDate(item.submittedAt)}</div>
        <div class="actions-row">
          <button class="mini-button" data-action="view" data-id="${
            item.id
          }">View</button>
          <button class="mini-button" data-action="approve" data-id="${
            item.id
          }">Approve</button>
          <button class="mini-button" data-action="reject" data-id="${
            item.id
          }">Reject</button>
          <button class="mini-button" data-action="delete" data-id="${
            item.id
          }">Delete</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderEmpty(message) {
  els.submissionList.innerHTML = `<div class="empty">${message}</div>`;
}

function handleTableClick(e) {
  const action = e.target.dataset.action;
  const id = e.target.dataset.id;
  if (!action || !id) return;

  if (action === "view") {
    openDrawer(id);
    return;
  }

  handleAction(action, id);
}

function openDrawer(id) {
  const item = state.submissions.find((s) => s.id === id);
  if (!item) return;

  els.detailTitle.textContent = item.api?.name || "Unnamed";
  els.detailSubtitle.textContent = item.api?.description || "No description";
  els.detailStatus.textContent = item.status || "pending";
  els.detailSubmitted.textContent = formatDate(item.submittedAt);
  els.detailReviewer.textContent = item.reviewedBy || "—";
  els.detailReason.textContent = item.rejectionReason || "—";
  els.detailNotes.textContent = item.notes || "—";
  els.detailLink.href = item.api?.link || "#";
  els.detailLink.textContent = item.api?.link || "Open";
  els.detailCategory.textContent = item.api?.category || "—";
  els.detailAuth.textContent = item.api?.auth || "—";
  els.detailHttps.textContent = String(item.api?.https ?? "—");
  els.detailCors.textContent = item.api?.cors || "—";
  els.detailPricing.textContent = item.api?.pricing || "—";
  els.detailRate.textContent = item.api?.rateLimit || "—";

  els.drawer.dataset.id = id;
  toggleDrawer(true);
}

function toggleDrawer(open) {
  if (open) {
    els.drawer.classList.add("open");
  } else {
    els.drawer.classList.remove("open");
  }
}

async function handleAction(action, id, presetReason = null) {
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }

  const payload = { submissionId: id, reviewedBy: "admin" };
  let method = "POST";
  let url = "";

  if (action === "approve") {
    url = "/admin/submissions/approve";
    method = "POST";
  } else if (action === "reject") {
    const reason = presetReason ?? prompt("Rejection reason?");
    if (!reason) return;
    payload.rejectionReason = reason;
    url = "/admin/submissions/reject";
    method = "PUT";
  } else if (action === "delete") {
    if (!confirm("Delete this submission permanently?")) return;
    url = "/admin/submissions/delete";
    method = "DELETE";
  }

  try {
    const res = await authFetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Action failed");

    showToast(data.message || `${action} completed`);
    logActivity(`${action.toUpperCase()} • ${id}`);
    fetchStats();
    fetchSubmissions();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function drawerAction(action) {
  const id = els.drawer.dataset.id;
  if (!id) return;
  handleAction(action, id);
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleString();
}

function showToast(message, type = "info") {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  els.toast.style.borderColor = type === "error" ? "#ef4444" : "var(--border)";
  clearTimeout(els.toast._timer);
  els.toast._timer = setTimeout(() => els.toast.classList.remove("show"), 2200);
}

function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(null, args), delay);
  };
}

function setLoading(isLoading) {
  if (els.refreshList) els.refreshList.disabled = isLoading;
  if (els.refreshAll) els.refreshAll.disabled = isLoading;
}

function stampSync() {
  const now = new Date().toLocaleTimeString();
  if (els.lastSync) els.lastSync.textContent = `Last sync: ${now}`;
}

function toggleAutoRefresh(enabled) {
  state.autoRefresh = enabled;
  if (els.autoRefreshToggle) els.autoRefreshToggle.checked = enabled;
  localStorage.setItem("autoRefresh", enabled);
  if (state.interval) {
    clearInterval(state.interval);
    state.interval = null;
  }
  if (enabled) {
    state.interval = setInterval(() => {
      fetchStats();
      fetchSubmissions();
    }, 45000);
  }
}

function toggleRequestDetails(headerEl) {
  const requestItem = headerEl.closest(".request-item");
  if (!requestItem) return;

  const detailsEl = requestItem.querySelector(".request-details");
  const arrowEl = headerEl.querySelector(".expand-arrow");

  if (detailsEl.style.display === "none") {
    detailsEl.style.display = "block";
    if (arrowEl) arrowEl.style.transform = "rotate(180deg)";
  } else {
    detailsEl.style.display = "none";
    if (arrowEl) arrowEl.style.transform = "rotate(0deg)";
  }
}

function logActivity(text) {
  const time = new Date().toLocaleTimeString();
  const li = document.createElement("li");
  li.textContent = `${time} — ${text}`;
  if (els.activityFeed) {
    els.activityFeed.prepend(li);
    while (els.activityFeed.children.length > 8) {
      els.activityFeed.removeChild(els.activityFeed.lastChild);
    }
  }
}

function exportJson() {
  if (!state.filtered.length) {
    showToast("Nothing to export", "error");
    return;
  }
  const blob = new Blob([JSON.stringify(state.filtered, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `submissions-${state.status}-${Date.now()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Exported JSON");
}

function bulkApprove() {
  const pending = state.filtered.filter((s) => s.status === "pending");
  if (!pending.length) {
    showToast("No pending items in view", "error");
    return;
  }
  const sample = pending.slice(0, 5);
  sample.forEach((item, idx) => {
    setTimeout(() => handleAction("approve", item.id), idx * 200);
  });
  showToast(`Queued ${sample.length} approvals`);
}

function bulkReject() {
  const pending = state.filtered.filter((s) => s.status === "pending");
  if (!pending.length) {
    showToast("No pending items in view", "error");
    return;
  }
  const reason = prompt(
    "Reason for rejection (applies to visible pending items)?"
  );
  if (!reason) return;
  const sample = pending.slice(0, 5);
  sample.forEach((item, idx) => {
    setTimeout(() => handleAction("reject", item.id, reason), idx * 200);
  });
  showToast(`Queued ${sample.length} rejections`);
}

function clearFilters() {
  els.searchInput.value = "";
  els.sortSelect.value = "submittedAt-desc";
  els.statusFilter.value = "pending";
  state.status = "pending";
  fetchSubmissions();
}

async function fetchCatalog() {
  if (!state.apiKey) {
    if (els.catalogSync)
      els.catalogSync.textContent = "Catalog: API key required";
    return;
  }
  try {
    if (els.catalogSync) els.catalogSync.textContent = "Catalog: loading...";
    const res = await authFetch("/admin/apis?source=all");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Failed to fetch catalog");
    state.catalog = data.data || [];
    applyCatalogFilters();
    if (els.catalogSync)
      els.catalogSync.textContent = `Catalog: ${state.catalog.length}`;
  } catch (err) {
    if (els.catalogSync) els.catalogSync.textContent = "Catalog: error";
    showToast(err.message, "error");
  }
}

function applyCatalogFilters() {
  const source = els.apiSourceFilter.value;
  const query = els.apiSearchInput.value.trim().toLowerCase();
  // Deduplicate by link (manual preferred over scraped)
  const deduped = [];
  const seen = new Map();
  for (const item of state.catalog) {
    const key = (item.link || "").toLowerCase();
    if (!key) continue;
    if (!seen.has(key)) {
      seen.set(key, item);
    } else {
      // Prefer manual over scraped
      if (item.source === "manual") {
        seen.set(key, item);
      }
    }
  }
  // If link is missing, fallback to name+category
  for (const item of state.catalog) {
    if (item.link) continue;
    const key = (item.name + "::" + item.category).toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, item);
    } else {
      if (item.source === "manual") {
        seen.set(key, item);
      }
    }
  }
  const dedupedArr = Array.from(seen.values());
  state.catalogFiltered = dedupedArr.filter((item) => {
    if (source !== "all" && item.source !== source) return false;
    if (!query) return true;
    const hay = [
      item.name,
      item.category,
      item.link,
      item.description,
      item.apiType,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(query);
  });
  renderCatalog();
}

function renderCatalog() {
  if (!state.catalogFiltered.length) {
    els.apiTableBody.innerHTML =
      '<div class="empty">No APIs match the filters.</div>';
    return;
  }

  // Calculate stats
  const total = state.catalog.length;
  const scraped = state.catalog.filter(
    (api) => api.source === "scraped"
  ).length;
  const manual = state.catalog.filter((api) => api.source === "manual").length;

  // Update stats display
  const statTotal = document.getElementById("stat-catalog-total");
  const statScraped = document.getElementById("stat-catalog-scraped");
  const statManual = document.getElementById("stat-catalog-manual");
  if (statTotal) statTotal.textContent = total;
  if (statScraped) statScraped.textContent = scraped;
  if (statManual) statManual.textContent = manual;

  els.apiTableBody.innerHTML = state.catalogFiltered
    .map((api) => {
      const isManual = api.source === "manual";
      const meta = state.catalogMeta[api.link] || {
        title: "loading...",
        alive: null,
        favicon: null,
      };
      const statusBadge =
        meta.alive === null
          ? ""
          : meta.alive
          ? "<span class='status-badge alive'>✓</span>"
          : "<span class='status-badge dead'>✗</span>";
      const faviconHtml = meta.favicon
        ? `<img src="${meta.favicon}" alt="favicon" class="api-favicon" onerror="this.style.display='none'"/>`
        : '<div class="api-favicon-placeholder">🔗</div>';
      return `<div class="table-row catalog-row" data-id="${
        api.id || ""
      }" data-source="${api.source || "unknown"}" data-link="${api.link}">
        <div class="api-header">
          <div class="api-favicon-wrapper">${faviconHtml}</div>
          <div class="api-info">
            <div class="row-title">${api.name || api.API || "Unnamed"}</div>
            <div class="muted">${meta.title || "loading..."}</div>
            <div class="muted" style="font-size: 0.8rem; margin-top: 4px;">${
              api.description || ""
            }</div>
          </div>
        </div>
        <div class="muted">${api.category || "—"}</div>
        <div><span class="badge ${
          isManual ? "pending" : "approved"
        }" title="Source: ${isManual ? "manually added" : "scraped"}">${
        api.category || "—"
      }</span>${statusBadge}</div>
        <div class="muted"><a href="${
          api.link || "#"
        }" target="_blank" rel="noopener">Link</a></div>
        <div class="actions-row">
          <button class="mini-button" data-caction="view" data-id="${
            api.id || ""
          }">View</button>
          <button class="mini-button" data-caction="edit" data-id="${
            api.id || ""
          }" ${isManual ? "" : "disabled"}>Edit</button>
          <button class="mini-button" data-caction="delete" data-id="${
            api.id || ""
          }" ${isManual ? "" : "disabled"}>Delete</button>
        </div>
      </div>`;
    })
    .join("");

  state.catalogFiltered.forEach((api) => {
    if (api.link && !state.catalogMeta[api.link]) {
      fetchApiMetadata(api.link).then(() => {
        const row = els.apiTableBody.querySelector(`[data-id="${api.id}"]`);
        if (row) {
          const meta = state.catalogMeta[api.link];
          const metaEl = row.querySelector(".muted");
          if (metaEl) metaEl.textContent = meta.title;

          // Update favicon
          const faviconWrapper = row.querySelector(".api-favicon-wrapper");
          if (faviconWrapper) {
            if (meta.favicon) {
              faviconWrapper.innerHTML = `<img src="${meta.favicon}" alt="favicon" class="api-favicon" onerror="this.style.display='none'"/>`;
            }
          }
        }
      });
    }
  });
}

function handleCatalogClick(e) {
  if (!e.target.classList.contains("mini-button")) return;
  const action = e.target.dataset.caction;
  const id = e.target.dataset.id;
  if (!action || !id) return;
  const item = state.catalog.find((a) => a.id === id);
  if (!item) return;
  if (action === "view") {
    window.open(item.documentation || item.link, "_blank");
    return;
  }
  if (action === "edit") {
    if (item.source !== "manual") {
      showToast("Only manual entries can be edited", "error");
      return;
    }
    openApiModal(item);
  } else if (action === "delete") {
    if (item.source !== "manual") {
      showToast("Only manual entries can be deleted", "error");
      return;
    }
    deleteManualApi(id);
  }
}

function openApiModal(data = null) {
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }
  state.apiMode = "form";
  const isEdit = !!(data && data.id);
  els.apiModalTitle.textContent = isEdit ? "Edit manual API" : "Add manual API";
  els.apiId.value = data?.id || "";
  els.apiName.value = data?.name || "";
  els.apiCategory.value = data?.category || "";
  els.apiLink.value = data?.link || "";
  els.apiDocs.value = data?.documentation || data?.link || "";
  els.apiAuth.value = data?.auth || "";
  els.apiHttps.value = String(data?.https ?? true);
  els.apiCors.value = data?.cors || "";
  els.apiType.value = data?.apiType || "REST";
  els.apiPricing.value = data?.pricing || "Unknown";
  els.apiRate.value = data?.rateLimit || "Unknown";
  els.apiDescription.value = data?.description || "";
  if (els.apiJson) {
    const draft = data
      ? JSON.stringify(
          {
            id: data.id,
            name: data.name,
            category: data.category,
            link: data.link,
            documentation: data.documentation || data.link,
            auth: data.auth,
            https: data.https,
            cors: data.cors,
            apiType: data.apiType,
            pricing: data.pricing,
            rateLimit: data.rateLimit,
            description: data.description,
          },
          null,
          2
        )
      : "";
    els.apiJson.value = draft;
    updateJsonStatus("Awaiting input", "info");
  }
  setApiMode("form");
  els.apiModal.classList.add("open");
  els.apiModal.setAttribute("aria-hidden", "false");
}

function closeApiModal() {
  els.apiModal.classList.remove("open");
  els.apiModal.setAttribute("aria-hidden", "true");
}

function setApiMode(mode) {
  state.apiMode = mode;
  const isJson = mode === "json";
  els.apiModeForm?.classList.toggle("active", !isJson ? true : false);
  els.apiModeJson?.classList.toggle("active", isJson);
  els.apiModeForm?.setAttribute("aria-pressed", String(!isJson));
  els.apiModeJson?.setAttribute("aria-pressed", String(isJson));
  if (els.apiFormGrid) els.apiFormGrid.style.display = isJson ? "none" : "grid";
  if (els.apiJsonBlock)
    els.apiJsonBlock.style.display = isJson ? "block" : "none";
  if (els.apiModeHint)
    els.apiModeHint.textContent = isJson
      ? "Paste a valid API JSON. If valid, fields will be filled for review."
      : "Fill the form fields or switch to JSON mode to paste.";
  if (isJson) validateJsonInput();
}

function normalizeApiPayload(raw, fallbackId = "") {
  const payload = {
    id: raw.id || fallbackId || undefined,
    name: (raw.name || "").trim(),
    category: (raw.category || "").trim(),
    link: (raw.link || "").trim(),
    documentation: (raw.documentation || raw.docs || raw.link || "").trim(),
    auth: (raw.auth || "").trim(),
    https:
      typeof raw.https === "boolean"
        ? raw.https
        : String(raw.https ?? "true").toLowerCase() === "true",
    cors: (raw.cors || "").toString().trim(),
    apiType: (raw.apiType || raw.type || "REST").trim() || "REST",
    pricing: (raw.pricing || raw.price || "Unknown").trim(),
    rateLimit: (raw.rateLimit || raw.rate || "Unknown").trim(),
    description: (raw.description || "").trim(),
  };

  if (!payload.documentation) payload.documentation = payload.link;
  const missing = ["name", "link", "description", "category"].filter(
    (k) => !payload[k]
  );
  if (missing.length) {
    throw new Error(`Missing required fields: ${missing.join(", ")}`);
  }
  return payload;
}

function getFormPayload() {
  return normalizeApiPayload({
    id: els.apiId.value || undefined,
    name: els.apiName.value,
    category: els.apiCategory.value,
    link: els.apiLink.value,
    documentation: els.apiDocs.value,
    auth: els.apiAuth.value,
    https: els.apiHttps.value,
    cors: els.apiCors.value,
    apiType: els.apiType.value,
    pricing: els.apiPricing.value,
    rateLimit: els.apiRate.value,
    description: els.apiDescription.value,
  });
}

function updateJsonStatus(text, tone = "info") {
  if (!els.apiJsonStatus) return;
  els.apiJsonStatus.textContent = text;
  const palette = {
    info: "rgba(255,255,255,0.3)",
    success: "rgba(34, 197, 94, 0.4)",
    error: "rgba(239, 68, 68, 0.4)",
  };
  els.apiJsonStatus.style.background = palette[tone] || palette.info;
  els.apiJsonStatus.style.color = "#fff";
  els.apiJsonStatus.style.border = "1px solid rgba(255,255,255,0.12)";
}

function validateJsonInput(showErrors = false) {
  if (!els.apiJson) return null;
  const raw = els.apiJson.value.trim();
  if (!raw) {
    updateJsonStatus("Paste JSON to validate", "info");
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") {
      throw new Error("JSON must be an object");
    }
    const payload = normalizeApiPayload(parsed, els.apiId.value);
    updateJsonStatus(
      "Valid JSON! Fields filled below for review. You may switch to Form mode to edit.",
      "success"
    );
    // Populate form fields but do NOT switch mode automatically
    els.apiId.value = payload.id || "";
    els.apiName.value = payload.name || "";
    els.apiCategory.value = payload.category || "";
    els.apiLink.value = payload.link || "";
    els.apiDocs.value = payload.documentation || payload.link || "";
    els.apiAuth.value = payload.auth || "";
    els.apiHttps.value = String(payload.https ?? true);
    els.apiCors.value = payload.cors || "";
    els.apiType.value = payload.apiType || "REST";
    els.apiPricing.value = payload.pricing || "Unknown";
    els.apiRate.value = payload.rateLimit || "Unknown";
    els.apiDescription.value = payload.description || "";
    // Do not call setApiMode("form") here
    return payload;
  } catch (err) {
    updateJsonStatus(err.message, "error");
    if (showErrors) showToast(err.message, "error");
    return null;
  }
}

async function submitApiForm(e) {
  e.preventDefault();
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }
  let payload = null;
  if (state.apiMode === "json") {
    payload = validateJsonInput(true);
    if (!payload) return;
  } else {
    try {
      payload = getFormPayload();
    } catch (err) {
      showToast(err.message, "error");
      return;
    }
  }

  const isEdit = !!payload.id;
  const method = isEdit ? "PUT" : "POST";

  try {
    const res = await authFetch("/admin/apis", {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Save failed");
    showToast(isEdit ? "Updated" : "Created");
    closeApiModal();
    fetchCatalog();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteManualApi(id) {
  if (!confirm("Delete this manual API?")) return;
  try {
    const res = await authFetch("/admin/apis", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Delete failed");
    showToast("Deleted manual API");
    fetchCatalog();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ===== CATEGORIES MANAGEMENT =====

async function fetchCategories() {
  try {
    const res = await fetch("/categories");
    if (!res.ok)
      throw new Error(`HTTP ${res.status}: Failed to fetch categories`);

    const data = await res.json();
    if (!data.success)
      throw new Error(data.error || "Failed to fetch categories");

    state.categories = data.data || [];

    // Update category count display
    const countEl = document.getElementById("category-count");
    if (countEl) {
      countEl.textContent = `${state.categories.length} categor${
        state.categories.length === 1 ? "y" : "ies"
      }`;
    }

    renderCategories();
    renderTrendyChips();
  } catch (err) {
    console.error("Failed to fetch categories:", err);
    const grid = document.getElementById("categories-grid");
    if (grid) {
      grid.innerHTML =
        '<div class="empty" style="grid-column: 1/-1; text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">Failed to load categories</div>';
    }
  }
}

function renderCategories() {
  const grid = document.getElementById("categories-grid");
  if (!grid) return;

  if (!state.categories || !state.categories.length) {
    grid.innerHTML =
      '<div class="empty" style="grid-column: 1/-1; text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">No categories found</div>';
    return;
  }

  // Get search and filter values
  const searchQuery =
    document.getElementById("category-search-input")?.value.toLowerCase() || "";
  const sortBy =
    document.getElementById("category-sort-select")?.value || "count";

  // Filter categories by search
  let filtered = state.categories.filter((cat) =>
    cat.name.toLowerCase().includes(searchQuery)
  );

  // Sort categories
  if (sortBy === "name") {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === "count") {
    filtered.sort((a, b) => b.count - a.count);
  }

  // Deterministic unique color per category using a hash
  function colorForCategory(name) {
    const palette = [
      {
        bg: "rgba(59,130,246,0.15)",
        border: "rgba(59,130,246,0.5)",
        accent: "rgb(59,130,246)",
      },
      {
        bg: "rgba(34,197,94,0.15)",
        border: "rgba(34,197,94,0.5)",
        accent: "rgb(34,197,94)",
      },
      {
        bg: "rgba(234,179,8,0.15)",
        border: "rgba(234,179,8,0.5)",
        accent: "rgb(234,179,8)",
      },
      {
        bg: "rgba(139,92,246,0.15)",
        border: "rgba(139,92,246,0.5)",
        accent: "rgb(139,92,246)",
      },
      {
        bg: "rgba(14,165,233,0.15)",
        border: "rgba(14,165,233,0.5)",
        accent: "rgb(14,165,233)",
      },
      {
        bg: "rgba(236,72,153,0.15)",
        border: "rgba(236,72,153,0.5)",
        accent: "rgb(236,72,153)",
      },
      {
        bg: "rgba(249,115,22,0.15)",
        border: "rgba(249,115,22,0.5)",
        accent: "rgb(249,115,22)",
      },
      {
        bg: "rgba(20,184,166,0.15)",
        border: "rgba(20,184,166,0.5)",
        accent: "rgb(20,184,166)",
      },
    ];
    // Simple string hash
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash << 5) - hash + name.charCodeAt(i);
      hash |= 0; // Convert to 32bit int
    }
    const idx = Math.abs(hash) % palette.length;
    return palette[idx];
  }

  grid.innerHTML = filtered
    .map((cat) => {
      const color = colorForCategory(cat.name || "");
      return `
    <div class="category-card" style="
      background: linear-gradient(135deg, ${color.bg}, ${color.bg});
      border: 2px solid ${color.border};
      border-radius: 12px;
      padding: 20px;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 160px;
    " 
    onmouseover="this.style.transform='translateY(-4px)'; this.style.borderColor='${
      color.accent
    }'; this.style.boxShadow='0 8px 24px ${color.accent}40';" 
    onmouseout="this.style.transform='none'; this.style.borderColor='${
      color.border
    }'; this.style.boxShadow='none';">
      <div style="flex: 1;">
        <div style="font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: ${
          color.accent
        }; margin-bottom: 8px; opacity: 0.9;">Category</div>
        <div style="font-size: 1.2rem; font-weight: 700; color: rgba(255,255,255,0.98); word-break: break-word; line-height: 1.3;">${
          cat.name
        }</div>
      </div>
      <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid ${
        color.border
      };">
        <div style="font-size: 1.8rem; font-weight: 800; color: ${
          color.accent
        }; line-height: 1;">${cat.count}</div>
        <div style="font-size: 0.75rem; color: rgba(255,255,255,0.6); margin-top: 4px; font-weight: 500;">API${
          cat.count !== 1 ? "s" : ""
        }</div>
      </div>
    </div>
  `;
    })
    .join("");

  // Show message if no results
  if (filtered.length === 0) {
    grid.innerHTML =
      '<div class="empty" style="grid-column: 1/-1; text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">No categories match your search</div>';
  }
}

// ===== TRENDY CATEGORIES =====

async function fetchTrendyCategories() {
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }
  try {
    const res = await authFetch("/trendy-categories");
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to load trendy categories");
    }
    state.trendyCategories = data.categories || [];
    renderTrendyChips();
  } catch (err) {
    console.error("Failed to fetch trendy categories:", err);
    showToast(err.message || "Failed to load trendy categories", "error");
  }
}

function renderTrendyChips() {
  const container = els.trendyChips;
  if (!container) return;

  const categories = state.categories.map((c) => c.name);
  if (!categories.length) {
    container.innerHTML =
      '<div style="color: rgba(255,255,255,0.6);">No categories available yet. Refresh after scraping.</div>';
    return;
  }

  const chips = categories
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const active = state.trendyCategories.includes(name);
      return `<button data-category="${name}" class="chip" style="padding: 6px 10px; border-radius: 999px; border: 1px solid ${
        active ? "#22d3ee" : "rgba(255,255,255,0.2)"
      }; background: ${
        active ? "rgba(34,211,238,0.15)" : "rgba(255,255,255,0.04)"
      }; color: #fff; font-size: 0.9rem; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px;">
        <span style="opacity: 0.9;">${name}</span>
        ${
          active
            ? '<span style="font-size: 12px; color: #22d3ee;">●</span>'
            : '<span style="font-size: 12px; color: rgba(255,255,255,0.4);">○</span>'
        }
      </button>`;
    })
    .join("");

  container.innerHTML = chips;
}

async function toggleTrendyCategory(name) {
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }
  const trimmed = (name || "").trim();
  if (!trimmed) return;

  const set = new Set(state.trendyCategories);
  if (set.has(trimmed)) {
    set.delete(trimmed);
  } else {
    set.add(trimmed);
  }
  await saveTrendyCategories(Array.from(set));
}

async function clearTrendyCategories() {
  if (!state.apiKey) {
    showToast("Add an admin API key first", "error");
    return;
  }
  if (!state.trendyCategories.length) return;
  await saveTrendyCategories([]);
}

async function saveTrendyCategories(list) {
  try {
    const res = await authFetch("/trendy-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories: list }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to save");
    }
    state.trendyCategories = data.categories || [];
    renderTrendyChips();
    showToast("Trendy categories updated");
  } catch (err) {
    console.error("Failed to save trendy categories:", err);
    showToast(err.message || "Failed to save trendy categories", "error");
  }
}

// ===== API KEY MANAGEMENT =====

async function fetchApiKeys() {
  try {
    const res = await authFetch("/admin/api-keys");
    const response = await res.json();
    if (res.ok) {
      state.apiKeys = response.data || [];
      renderApiKeys();
    }
  } catch (err) {
    console.error("Failed to fetch API keys:", err);
  }
}

function renderApiKeys() {
  const container = document.getElementById("api-keys-container");
  const tbody = document.getElementById("api-keys-table-body");
  if (!tbody) return;

  // Show the container if we have an API key
  if (container && state.apiKey) {
    container.style.display = "block";
  }

  if (!state.apiKeys.length) {
    tbody.innerHTML =
      '<tr><td colspan="6" style="text-align: center; padding: 20px; color: rgba(255,255,255,0.5);">No API keys yet</td></tr>';
    return;
  }

  tbody.innerHTML = state.apiKeys
    .map(
      (key) => `
    <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
      <td style="padding: 10px 8px;">${key.name}</td>
      <td style="padding: 10px 8px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <code style="font-family: monospace; font-size: 0.85rem; color: rgba(255,255,255,0.85);">${
            key.keyPreview
          }</code>
          <button class="mini-button" onclick="copyApiKey('${
            key.id
          }')" title="Copy full key">Copy</button>
        </div>
      </td>
      <td style="padding: 10px 8px;">${key.scope.join(", ")}</td>
      <td style="padding: 10px 8px; font-size: 0.85rem;">${new Date(
        key.createdAt
      ).toLocaleDateString()}</td>
      <td style="padding: 10px 8px; font-size: 0.85rem;">${
        key.lastUsed ? new Date(key.lastUsed).toLocaleDateString() : "Never"
      }</td>
      <td style="padding: 10px 8px; text-align: center;">
        <button class="mini-button" onclick="deleteApiKey('${
          key.id
        }')">Delete</button>
      </td>
    </tr>
  `
    )
    .join("");
}

function openKeyModal() {
  document.getElementById("key-modal").classList.add("open");
  document.getElementById("key-form").reset();
}

function closeKeyModal() {
  document.getElementById("key-modal").classList.remove("open");
}

async function createApiKey(e) {
  e.preventDefault();

  const name = document.getElementById("key-name").value.trim();
  const scopeCheckboxes = document.querySelectorAll(
    'input[name="scope"]:checked'
  );
  const scope = Array.from(scopeCheckboxes).map((cb) => cb.value);

  if (!name || !scope.length) {
    showToast("Provide key name and select at least one scope", "error");
    return;
  }

  try {
    const res = await authFetch("/admin/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, scope }),
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to create key");

    showToast(
      `✅ Key created! Copy this value before closing:\n\n${data.key.key}`,
      "success"
    );
    closeKeyModal();
    fetchApiKeys();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteApiKey(id) {
  if (!confirm("Delete this API key? It cannot be recovered.")) return;

  try {
    const res = await authFetch("/admin/api-keys", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to delete key");

    showToast("API key deleted");
    fetchApiKeys();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// Expose deleteApiKey globally for onclick handlers
window.deleteApiKey = deleteApiKey;

// Copy API key functionality: fetch key securely then copy to clipboard
async function copyApiKey(id) {
  try {
    const res = await authFetch("/admin/api-keys?id=" + encodeURIComponent(id));
    const data = await res.json();
    if (!res.ok || !data.success || !data.key || !data.key.key) {
      throw new Error(data.error || "Failed to fetch key");
    }
    await navigator.clipboard.writeText(data.key.key);
    showToast("API key copied to clipboard");
  } catch (err) {
    console.error("Copy key failed:", err);
    showToast(err.message || "Could not copy key", "error");
  }
}
window.copyApiKey = copyApiKey;

// FILE VIEWER FUNCTIONS
function openFileViewer(filePath) {
  const modal = document.getElementById("file-viewer-modal");
  const titleEl = document.getElementById("file-viewer-title");
  const pathEl = document.getElementById("file-viewer-path");
  const contentEl = document.getElementById("file-viewer-content");

  if (!modal) return;

  // Show loading state
  titleEl.textContent = "File Viewer";
  pathEl.textContent = filePath;
  contentEl.innerHTML =
    '<p style="color: rgba(255,255,255,0.5);">Loading...</p>';
  modal.style.display = "flex";

  // Fetch file content
  fetchFileContent(filePath);
}

async function fetchFileContent(filePath) {
  try {
    const res = await authFetch(
      `/admin/files/read?path=${encodeURIComponent(filePath)}`
    );
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to load file");
    }

    const contentEl = document.getElementById("file-viewer-content");
    const pathEl = document.getElementById("file-viewer-path");

    // Update path with file info
    pathEl.textContent = `${filePath} • ${formatFileSize(
      data.size
    )} • Modified: ${new Date(data.mtime).toLocaleString()}`;

    // Determine file type and apply syntax highlighting
    const fileExt = filePath.split(".").pop().toLowerCase();
    let highlightedContent = data.content;

    if (fileExt === "json") {
      // Pretty-print JSON
      try {
        const parsed = JSON.parse(data.content);
        highlightedContent = JSON.stringify(parsed, null, 2);
        contentEl.style.backgroundColor = "rgba(0,0,0,0.3)";
      } catch (e) {
        // If not valid JSON, just display as-is
      }
    }

    // Create highlighted code block
    const codeBlock = document.createElement("pre");
    codeBlock.style.margin = "0";
    codeBlock.style.whiteSpace = "pre-wrap";
    codeBlock.style.wordWrap = "break-word";
    codeBlock.style.color = "#e5e7eb";

    // Simple syntax highlighting for JSON
    if (fileExt === "json") {
      codeBlock.innerHTML = highlightJson(highlightedContent);
    } else {
      codeBlock.textContent = highlightedContent;
    }

    contentEl.innerHTML = "";
    contentEl.appendChild(codeBlock);
  } catch (err) {
    console.error("Failed to fetch file:", err);
    const contentEl = document.getElementById("file-viewer-content");
    contentEl.innerHTML = `<p style="color: #ef4444;">Error loading file: ${err.message}</p>`;
  }
}

function highlightJson(jsonString) {
  // Simple JSON syntax highlighting
  return jsonString
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      function (match) {
        let cls = "number";
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = "key";
          } else {
            cls = "string";
          }
        } else if (/true|false/.test(match)) {
          cls = "boolean";
        } else if (/null/.test(match)) {
          cls = "null";
        }
        return `<span style="color: ${getColorForJsonType(
          cls
        )}">${match}</span>`;
      }
    );
}

function getColorForJsonType(type) {
  const colors = {
    key: "#8dd6f5", // Blue for keys
    string: "#a4d066", // Green for strings
    number: "#d4a574", // Orange for numbers
    boolean: "#f17d7d", // Red for booleans
    null: "#9ca3af", // Gray for null
  };
  return colors[type] || "#e5e7eb";
}

function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

function closeFileViewer() {
  const modal = document.getElementById("file-viewer-modal");
  if (modal) {
    modal.style.display = "none";
  }
}

// Wire up file viewer modal close button
document.addEventListener("DOMContentLoaded", () => {
  const closeBtn = document.getElementById("file-viewer-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", closeFileViewer);
  }

  // Close modal when clicking outside
  const modal = document.getElementById("file-viewer-modal");
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeFileViewer();
      }
    });
  }
});

// Expose file viewer functions globally
window.openFileViewer = openFileViewer;

// PAGE NAVIGATION SETUP
function setupPageNavigation() {
  const navItems = document.querySelectorAll(".nav-item");
  const pages = document.querySelectorAll(".page");
  const pageTitle = document.getElementById("page-title");

  const pageTitles = {
    "api-keys": "API Keys",
    submissions: "Pending Submissions",
    catalog: "API Catalog",
    health: "Health Check",
    stats: "Statistics & Activity",
  };

  navItems.forEach((item) => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      const pageId = item.getAttribute("data-page");

      // Remove active class from all nav items and pages
      navItems.forEach((ni) => ni.classList.remove("active"));
      pages.forEach((p) => p.classList.remove("active"));

      // Add active class to clicked nav item and corresponding page
      item.classList.add("active");
      const pageEl = document.getElementById(`page-${pageId}`);
      if (pageEl) {
        pageEl.classList.add("active");
        pageTitle.textContent = pageTitles[pageId] || "Dashboard";
      }
    });
  });

  // Initialize with API Keys page visible
  const defaultPage = document.querySelector('.nav-item[data-page="api-keys"]');
  if (defaultPage) {
    defaultPage.click();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setupPageNavigation();
  init();
});
