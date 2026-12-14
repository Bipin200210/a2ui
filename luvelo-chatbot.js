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
