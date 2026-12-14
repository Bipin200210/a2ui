(function (global) {
  function injectStyles() {
    if (document.getElementById("luvelo-chatbot-styles")) return;
    var style = document.createElement("style");
    style.id = "luvelo-chatbot-styles";
    style.textContent = `:root {
      --luvelo-red: #b00e28;
      --luvelo-red-dark: #930b21;
      --luvelo-blush: #fdf3f4;
      --luvelo-blush-hover: #fae6e9;
      --luvelo-text: #1a1a1a;
      --luvelo-muted: #595959;
      --luvelo-time: #6b7280;
      --luvelo-border: #b00e28;
      --luvelo-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: var(--font-sans);
      background: #f5f5f7;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      color: var(--luvelo-text);
    }

    /* Outer wrapper for widget + FAB */
    .luvelo-widget-container {
      width: 100%;
      max-width: 520px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 14px;
      transition: max-width 0.25s ease;
    }

    .luvelo-widget-container.expanded {
      max-width: 760px;
    }

    /* Main Chat Card */
    .luvelo-chat-card {
      width: 100%;
      background: #ffffff;
      border: 1.5px solid var(--luvelo-border);
      border-radius: 16px;
      box-shadow: var(--luvelo-shadow);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: all 0.25s ease;
    }

    .luvelo-chat-card.hidden {
      display: none;
    }

    /* Header */
    .luvelo-header {
      background: var(--luvelo-red);
      color: #ffffff;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .luvelo-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .luvelo-logo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.2px;
      white-space: nowrap;
    }

    .luvelo-divider {
      width: 1px;
      height: 18px;
      background: rgba(255, 255, 255, 0.45);
      flex-shrink: 0;
    }

    .luvelo-subtitle {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 14.5px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .luvelo-header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .luvelo-icon-btn {
      background: transparent;
      border: none;
      color: #ffffff;
      cursor: pointer;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s ease;
    }

    .luvelo-icon-btn:hover {
      background: rgba(255, 255, 255, 0.16);
    }

    /* Body */
    .luvelo-body {
      padding: 24px 22px 18px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      max-height: 75vh;
      overflow-y: auto;
    }

    /* Hero Section */
    .luvelo-hero {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .luvelo-hero-text {
      flex: 1;
      min-width: 0;
    }

    .luvelo-hero-text h1 {
      font-size: clamp(22px, 4vw, 27px);
      font-weight: 800;
      color: #111827;
      margin-bottom: 10px;
      line-height: 1.2;
      letter-spacing: -0.3px;
    }

    .luvelo-hero-text p {
      font-size: 14.5px;
      line-height: 1.48;
      color: #2b2b2b;
    }

    .luvelo-highlight {
      color: var(--luvelo-red);
      font-weight: 700;
    }

    .luvelo-hero-illustration {
      width: 142px;
      height: 142px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Try asking me about */
    .luvelo-section-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 12px;
    }

    .luvelo-section-bar {
      width: 3.5px;
      height: 17px;
      background: var(--luvelo-red);
      border-radius: 99px;
      display: inline-block;
    }

    .luvelo-cards-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }

    .luvelo-topic-card {
      background: var(--luvelo-blush);
      border: 1px solid transparent;
      border-radius: 12px;
      padding: 14px 10px;
      text-align: center;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
    }

    .luvelo-topic-card:hover {
      background: var(--luvelo-blush-hover);
      border-color: rgba(176, 14, 40, 0.22);
      transform: translateY(-1px);
    }

    .luvelo-topic-card-icon {
      color: var(--luvelo-red);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 2px;
    }

    .luvelo-topic-card h3 {
      font-size: 13.5px;
      font-weight: 700;
      color: #111827;
      line-height: 1.25;
    }

    .luvelo-topic-card p {
      font-size: 11.5px;
      line-height: 1.38;
      color: var(--luvelo-muted);
    }

    /* Chat Messages */
    .luvelo-messages {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-top: 4px;
    }

    .luvelo-msg-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .luvelo-msg-row.user {
      justify-content: flex-end;
    }

    .luvelo-bot-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: var(--luvelo-red);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .luvelo-msg-content {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-width: 82%;
    }

    .luvelo-bubble {
      background: var(--luvelo-blush);
      color: #1f2937;
      padding: 12px 15px;
      border-radius: 14px;
      font-size: 13.5px;
      line-height: 1.48;
    }

    .luvelo-msg-row.user .luvelo-bubble {
      background: var(--luvelo-red);
      color: #ffffff;
      border-bottom-right-radius: 4px;
    }

    .luvelo-time {
      font-size: 11px;
      color: var(--luvelo-time);
      padding-left: 2px;
    }

    /* Footer / Input Bar */
    .luvelo-footer {
      border-top: 1px solid #efefef;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      gap: 10px;
      background: #ffffff;
    }

    .luvelo-attach-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: #f3f4f6;
      color: #4b5563;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background 0.15s ease;
    }

    .luvelo-attach-btn:hover {
      background: #e5e7eb;
    }

    .luvelo-input-wrap {
      flex: 1;
      display: flex;
      align-items: center;
      border: 1.5px solid var(--luvelo-red);
      border-radius: 999px;
      padding: 0 14px;
      height: 40px;
      background: #ffffff;
    }

    .luvelo-input-wrap input {
      width: 100%;
      border: none;
      outline: none;
      font-family: inherit;
      font-size: 13px;
      color: #111827;
      background: transparent;
    }

    .luvelo-input-wrap input::placeholder {
      color: #7b7f87;
    }

    .luvelo-send-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: none;
      background: var(--luvelo-red);
      color: #ffffff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background 0.15s ease, transform 0.1s ease;
    }

    .luvelo-send-btn:hover {
      background: var(--luvelo-red-dark);
    }

    .luvelo-send-btn:active {
      transform: scale(0.95);
    }

    /* Floating Launcher Button */
    .luvelo-fab {
      width: 54px;
      height: 54px;
      border-radius: 50%;
      border: none;
      background: var(--luvelo-red);
      color: #ffffff;
      box-shadow: 0 8px 20px rgba(176, 14, 40, 0.35);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s ease, transform 0.15s ease;
    }

    .luvelo-fab:hover {
      background: var(--luvelo-red-dark);
      transform: translateY(-2px);
    }

    /* OutSystems-style UI Components inside Chat */
    .os-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 12px;
      margin-top: 8px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
    }

    .os-card-header {
      font-size: 13px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* Search List */
    .os-search-box {
      width: 100%;
      padding: 7px 12px;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      font-size: 12.5px;
      margin-bottom: 8px;
      outline: none;
    }

    .os-search-box:focus {
      border-color: var(--luvelo-red);
    }

    .os-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .os-list-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 10px;
      background: #f9fafb;
      border-radius: 8px;
      font-size: 12.5px;
    }

    /* Table with Tags */
    .os-table-wrap {
      width: 100%;
      overflow-x: auto;
    }

    .os-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      text-align: left;
    }

    .os-table th {
      background: #fdf3f4;
      color: var(--luvelo-red);
      font-weight: 700;
      padding: 8px;
      border-bottom: 1px solid #f3d5da;
    }

    .os-table td {
      padding: 8px;
      border-bottom: 1px solid #f3f4f6;
      color: #374151;
    }

    .os-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
    }

    .os-tag.red { background: #fee2e2; color: #b91c1c; }
    .os-tag.green { background: #dcfce7; color: #15803d; }
    .os-tag.amber { background: #fef3c7; color: #b45309; }
    .os-tag.blue { background: #dbeafe; color: #1d4ed8; }

    /* Accordion */
    .os-accordion {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .os-acc-item {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      overflow: hidden;
    }

    .os-acc-trigger {
      width: 100%;
      background: #f9fafb;
      border: none;
      padding: 9px 12px;
      font-size: 12.5px;
      font-weight: 600;
      color: #111827;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      text-align: left;
    }

    .os-acc-content {
      display: none;
      padding: 9px 12px;
      font-size: 12px;
      color: #4b5563;
      background: #ffffff;
      border-top: 1px solid #e5e7eb;
    }

    .os-acc-item.open .os-acc-content {
      display: block;
    }

    /* Timeline */
    .os-timeline {
      border-left: 2px solid #f3d5da;
      margin-left: 6px;
      padding-left: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .os-timeline-item {
      position: relative;
      font-size: 12.5px;
    }

    .os-timeline-item::before {
      content: "";
      position: absolute;
      left: -19px;
      top: 4px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--luvelo-red);
    }

    .os-timeline-date {
      font-size: 11px;
      color: var(--luvelo-time);
      font-weight: 600;
    }

    /* Patient Card with Avatar */
    .os-patient-card {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-left: 4px solid var(--luvelo-red);
      border-radius: 12px;
      padding: 10px 12px;
      margin-top: 8px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
    }

    .os-patient-avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: #fdf3f4;
      color: var(--luvelo-red);
      border: 1.5px solid #f3d5da;
      font-weight: 700;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .os-patient-info {
      flex: 1;
      min-width: 0;
    }

    .os-patient-name {
      font-size: 13.5px;
      font-weight: 700;
      color: #111827;
    }

    .os-patient-meta {
      font-size: 11.5px;
      color: var(--luvelo-muted);
      margin-top: 2px;
    }

    /* Alert Banner */
    .os-alert {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 12px;
      margin-top: 8px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    /* Vitals / Stat Chips */
    .os-stats-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-top: 8px;
    }

    .os-stat-box {
      background: #fdf3f4;
      border-radius: 8px;
      padding: 8px;
      text-align: center;
    }

    .os-stat-val {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--luvelo-red);
    }

    .os-stat-lbl {
      font-size: 10.5px;
      color: var(--luvelo-muted);
      margin-top: 2px;
    }

    /* Luvelo Clinical Design System â€” Locked Card Top Accent */
    .os-card {
      border-top: 3px solid var(--luvelo-red);
    }

    /* Lab Results Tabs */
    .os-tabs {
      display: flex;
      gap: 6px;
      margin-bottom: 8px;
    }

    .os-tab {
      border: 1px solid #e5e7eb;
      background: #f9fafb;
      color: #4b5563;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
    }

    .os-tab.active {
      background: var(--luvelo-red);
      color: #ffffff;
      border-color: var(--luvelo-red);
    }

    /* Medical History Checklist */
    .os-checklist {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12.5px;
    }

    .os-check-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 8px;
      background: #f9fafb;
      border-radius: 6px;
    }

    /* Health Score Gauge */
    .os-gauge-wrap {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .os-gauge-circle {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      border: 5px solid var(--luvelo-red);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 15px;
      color: #111827;
      flex-shrink: 0;
    }

    .os-gauge-circle span {
      font-size: 9px;
      font-weight: 600;
      color: var(--luvelo-muted);
    }

    /* Assistant Quick Actions */
    .os-quick-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }

    .os-action-pill {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 999px;
      padding: 5px 11px;
      font-size: 11.5px;
      font-weight: 600;
      color: #374151;
      cursor: pointer;
      transition: border-color 0.15s ease, color 0.15s ease;
    }

    .os-action-pill:hover {
      border-color: var(--luvelo-red);
      color: var(--luvelo-red);
    }

    /* Responsive Adjustments */
    @media (max-width: 520px) {
      body {
        padding: 10px;
      }

      .luvelo-header {
        padding: 12px 14px;
      }

      .luvelo-logo {
        font-size: 16px;
      }

      .luvelo-subtitle {
        font-size: 13px;
      }

      .luvelo-body {
        padding: 18px 14px 14px;
        gap: 16px;
      }

      .luvelo-hero {
        flex-direction: column-reverse;
        text-align: center;
      }

      .luvelo-hero-illustration {
        width: 116px;
        height: 116px;
      }

      .luvelo-cards-grid {
        grid-template-columns: 1fr;
      }

      .luvelo-topic-card {
        flex-direction: row;
        text-align: left;
        padding: 12px 14px;
        gap: 12px;
      }

      .luvelo-topic-card-icon {
        margin-bottom: 0;
        flex-shrink: 0;
      }

      .luvelo-footer {
        padding: 10px 12px;
        gap: 8px;
      }
    }
`;
    document.head.appendChild(style);
  }

  function initLuveloChatbot() {
    injectStyles();
(function () {
      const widget = document.getElementById("luveloWidget");
      const chatCard = document.getElementById("luveloChatCard");
      const expandBtn = document.getElementById("expandBtn");
      const closeBtn = document.getElementById("closeBtn");
      const fab = document.getElementById("luveloFab");
      const form = document.getElementById("luveloForm");
      const input = document.getElementById("luveloInput");
      const messages = document.getElementById("luveloMessages");
      const bodyEl = document.getElementById("luveloBody");

      expandBtn.addEventListener("click", () => {
        widget.classList.toggle("expanded");
      });

      closeBtn.addEventListener("click", () => {
        chatCard.classList.add("hidden");
      });

      fab.addEventListener("click", () => {
        chatCard.classList.toggle("hidden");
      });

      function appendUserMessage(text) {
        const row = document.createElement("div");
        row.className = "luvelo-msg-row user";
        row.innerHTML = `
          <div class="luvelo-msg-content">
            <div class="luvelo-bubble"></div>
          </div>
        `;
        row.querySelector(".luvelo-bubble").textContent = text;
        messages.appendChild(row);
        bodyEl.scrollTop = bodyEl.scrollHeight;
      }

      function appendBotComponent(htmlContent) {
        const row = document.createElement("div");
        row.className = "luvelo-msg-row";
        row.innerHTML = `
          <div class="luvelo-bot-avatar" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 20.5C12 20.5 4 15.2 4 9.4C4 6.7 6.1 4.6 8.7 4.6C10.2 4.6 11.5 5.4 12 6.5C12.5 5.4 13.8 4.6 15.3 4.6C17.9 4.6 20 6.7 20 9.4C20 15.2 12 20.5 12 20.5Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M8.5 11.2C9.3 12.6 11.2 13.7 12.6 13.3C13.7 13 14.5 11.8 14.8 10.8" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="luvelo-msg-content">
            ${htmlContent}
            <span class="luvelo-time">Just now</span>
          </div>
        `;
        messages.appendChild(row);
        bodyEl.scrollTop = bodyEl.scrollHeight;

        // Wire Search List filter if present
        const searchInput = row.querySelector(".os-search-box");
        if (searchInput) {
          searchInput.addEventListener("input", (e) => {
            const q = e.target.value.toLowerCase();
            row.querySelectorAll(".os-list-item").forEach((item) => {
              item.style.display = item.textContent.toLowerCase().includes(q) ? "flex" : "none";
            });
          });
        }

        // Wire Accordion toggles if present
        row.querySelectorAll(".os-acc-trigger").forEach((btn) => {
          btn.addEventListener("click", () => {
            btn.parentElement.classList.toggle("open");
          });
        });
      }

      const patientCardHtml = `
        <div class="os-patient-card">
          <div class="os-patient-avatar">JD</div>
          <div class="os-patient-info">
            <div class="os-patient-name">John Doe</div>
            <div class="os-patient-meta">ID: #PT-10482 &bull; 45 yrs, Male &bull; O+</div>
          </div>
          <span class="os-tag green">Active</span>
        </div>
      `;

      const topicTemplates = {
        "Medical History": `
          <div class="luvelo-bubble">Here is the patient's <strong>Medical History</strong>:</div>
          ${patientCardHtml}
          <div class="os-alert">
            <span>&#9888;&#65039;</span>
            <span><strong>Allergy Alert:</strong> Severe Penicillin allergy documented.</span>
          </div>
          <div class="os-card">
            <div class="os-card-header"><span>Conditions &amp; Allergies</span><span class="os-tag blue">OutSystems List</span></div>
            <input type="text" class="os-search-box" placeholder="Search diagnoses or allergies..." />
            <ul class="os-list">
              <li class="os-list-item"><span>Type 2 Diabetes</span><span class="os-tag amber">Chronic</span></li>
              <li class="os-list-item"><span>Penicillin Allergy</span><span class="os-tag red">High Risk</span></li>
              <li class="os-list-item"><span>Hypertension</span><span class="os-tag green">Controlled</span></li>
            </ul>
          </div>
          <div class="os-card">
            <div class="os-card-header"><span>medical-history-checklist</span><span class="os-tag blue">Checklist</span></div>
            <div class="os-checklist">
              <div class="os-check-item"><span>Hypertension</span><span class="os-tag red">YES</span></div>
              <div class="os-check-item"><span>Type 2 Diabetes</span><span class="os-tag red">YES</span></div>
              <div class="os-check-item"><span>Asthma</span><span class="os-tag green">NO</span></div>
            </div>
          </div>
          <div class="os-quick-actions">
            <button type="button" class="os-action-pill">&#9889; Generate Follow-up</button>
            <button type="button" class="os-action-pill">&#128138; Refill Meds</button>
            <button type="button" class="os-action-pill">&#128197; Schedule Visit</button>
          </div>
        `,
        "Visit History": `
          <div class="luvelo-bubble">Here is the patient's <strong>Visit History</strong>:</div>
          ${patientCardHtml}
          <div class="os-stats-row">
            <div class="os-stat-box"><div class="os-stat-val">124/78</div><div class="os-stat-lbl">BP (mmHg)</div></div>
            <div class="os-stat-box"><div class="os-stat-val">72 bpm</div><div class="os-stat-lbl">Heart Rate</div></div>
            <div class="os-stat-box"><div class="os-stat-val">98%</div><div class="os-stat-lbl">SpO2</div></div>
          </div>
          <div class="os-card">
            <div class="os-card-header"><span>Recent Visits</span><span class="os-tag blue">Timeline</span></div>
            <div class="os-timeline">
              <div class="os-timeline-item">
                <div class="os-timeline-date">Nov 12, 2026 â€” Cardiology</div>
                <div>Routine ECG &amp; blood pressure follow-up.</div>
              </div>
              <div class="os-timeline-item">
                <div class="os-timeline-date">Sep 04, 2026 â€” General Medicine</div>
                <div>Annual physical exam &amp; lab panel.</div>
              </div>
            </div>
          </div>
          <div class="os-card">
            <div class="os-accordion">
              <div class="os-acc-item open">
                <button type="button" class="os-acc-trigger"><span>Clinical Notes (Nov 12)</span><span>&#9662;</span></button>
                <div class="os-acc-content">BP 124/78 mmHg. Continue current medication; next checkup in 3 months.</div>
              </div>
              <div class="os-acc-item">
                <button type="button" class="os-acc-trigger"><span>Lab Results Summary</span><span>&#9662;</span></button>
                <div class="os-acc-content">HbA1c: 6.4% (Target met). Lipid panel within normal range.</div>
              </div>
            </div>
          </div>
        `,
        "Surgery Details": `
          <div class="luvelo-bubble">Here are the patient's <strong>Surgery Details</strong>:</div>
          ${patientCardHtml}
          <div class="os-card">
            <div class="os-card-header"><span>Surgical Procedures</span><span class="os-tag blue">Table</span></div>
            <div class="os-table-wrap">
              <table class="os-table">
                <thead>
                  <tr><th>Procedure</th><th>Date</th><th>Outcome</th></tr>
                </thead>
                <tbody>
                  <tr><td>Appendectomy</td><td>Mar 2022</td><td><span class="os-tag green">Recovered</span></td></tr>
                  <tr><td>Knee Arthroscopy</td><td>Aug 2024</td><td><span class="os-tag green">Successful</span></td></tr>
                </tbody>
              </table>
            </div>
          </div>
        `
      };

      document.querySelectorAll(".luvelo-topic-card").forEach((card) => {
        card.addEventListener("click", () => {
          const title = card.querySelector("h3")?.textContent?.trim();
          const prompt = card.getAttribute("data-prompt");
          if (prompt) appendUserMessage(prompt);
          if (title && topicTemplates[title]) {
            appendBotComponent(topicTemplates[title]);
          }
        });
      });

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        appendUserMessage(text);
        input.value = "";
        const lower = text.toLowerCase();
        if (lower.includes("visit")) appendBotComponent(topicTemplates["Visit History"]);
        else if (lower.includes("surgery")) appendBotComponent(topicTemplates["Surgery Details"]);
        else appendBotComponent(topicTemplates["Medical History"]);
      });
    })();

  }

  global.LuveloChatbot = {
    init: initLuveloChatbot
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLuveloChatbot);
  } else {
    initLuveloChatbot();
  }
})(window);
