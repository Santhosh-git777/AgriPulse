/**
 * AgriPulse Diagnostic View Renderer
 * Formats Action Window directive, multi-modal evidence matrix, weather vectors, and Real AI badges.
 */
const DiagnosticView = (function () {

  // Attach Print and Web Share event handlers
  document.addEventListener("DOMContentLoaded", function () {
    const printBtn = document.getElementById("printAdvisoryBtn");
    const shareBtn = document.getElementById("shareAdvisoryBtn");

    if (printBtn) {
      printBtn.addEventListener("click", function () {
        window.print();
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        const crop = document.getElementById("reportMeta") ? document.getElementById("reportMeta").textContent : "Field Assessment";
        const directive = document.getElementById("triageStateTitle") ? document.getElementById("triageStateTitle").textContent : "AgriPulse Report";

        if (navigator.share) {
          navigator.share({
            title: "AgriPulse Field Intelligence Report",
            text: `[AgriPulse Advisory] ${crop} - Directive: ${directive}`,
            url: window.location.href
          }).catch(err => console.log("Share cancelled or failed:", err));
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(`[AgriPulse Advisory] ${crop} - Directive: ${directive}\nURL: ${window.location.href}`);
          alert("Advisory summary copied to clipboard!");
        } else {
          alert("Sharing not supported on this browser.");
        }
      });
    }
  });

  function renderResults(data) {
    const resultsSection = document.getElementById("resultsSection");
    const errorCard = document.getElementById("errorCard");
    const pipelineSection = document.getElementById("analysisPipeline");

    // Hide pipeline & error card, show results section
    if (pipelineSection) pipelineSection.classList.add("hidden");
    errorCard.classList.add("hidden");
    resultsSection.classList.remove("hidden");

    // Force CSS animation reset for staggered card reveal
    Array.from(resultsSection.children).forEach(child => {
      child.style.animation = 'none';
      child.offsetHeight;
      child.style.animation = null;
    });

    if (typeof scrollToElementWithHeaderOffset === "function") {
      scrollToElementWithHeaderOffset(resultsSection);
    } else {
      resultsSection.scrollIntoView({ behavior: "smooth" });
    }

    // AI Transparency Badge
    const aiBadge = document.getElementById("aiEngineBadge");
    if (aiBadge) {
      if (data.is_mock) {
        aiBadge.className = "engine-badge status-mock";
        aiBadge.textContent = "⚠️ Demo Fallback Mode";
      } else {
        aiBadge.className = "engine-badge";
        aiBadge.textContent = "⚡ Live Gemini 3.6 Flash";
      }
    }

    // Location Badge & Meta
    const locName = data.location ? data.location.display_name : "Current Coordinates";
    const locBadge = document.getElementById("reportLocationBadge");
    if (locBadge) locBadge.textContent = `📍 ${locName}`;

    document.getElementById("reportMeta").textContent = 
      `Field assessment for ${data.crop_type} at ${locName}`;

    // Sync ActiveLocationState across all views
    if (typeof ActiveLocationState !== "undefined") {
      ActiveLocationState.updateFromBackendResponse(data);
    }

    // Triage Action Window Banner
    renderTriageBanner(data.triage_state, data.action_window);

    // Suspected Agronomic Issues
    renderSuspectedIssues(data.suspected_issues, data.crop_type);

    // Microclimate Weather Card
    renderWeatherSummary(data.weather_summary);

    // Multi-Modal Evidence Matrix
    renderEvidenceMatrix(data.evidence);

    // Action Window Steps
    renderActionSteps(data.action_window);

    // Disclaimers
    renderDisclaimers(data.disclaimers);
  }

  function renderTriageBanner(triageState, actionWindow) {
    const banner = document.getElementById("triageBanner");
    const iconEl = document.getElementById("triageIcon");
    const titleEl = document.getElementById("triageStateTitle");
    const directiveEl = document.getElementById("triageDirective");

    banner.className = "triage-banner"; // reset classes

    let icon = "🚨";
    let stateClass = "state-act";

    if (triageState.includes("WAIT")) {
      icon = "⏳";
      stateClass = "state-wait";
    } else if (triageState.includes("EXPERT")) {
      icon = "👨‍🌾";
      stateClass = "state-expert";
    }

    banner.classList.add(stateClass);
    iconEl.textContent = icon;
    titleEl.textContent = triageState;
    directiveEl.textContent = actionWindow ? actionWindow.directive : "Field evaluation completed.";
  }

  function renderSuspectedIssues(issues, cropType) {
    const container = document.getElementById("suspectedIssuesList");
    container.innerHTML = "";

    if (!issues || issues.length === 0) {
      container.innerHTML = `<p class="issue-summary">No specific disease patterns identified. Symptoms appear non-specific for ${escapeHtml(cropType)}.</p>`;
      return;
    }

    issues.forEach(issue => {
      const strength = issue.evidence_strength || "Medium";
      let strengthClass = "badge-medium";
      if (strength.toLowerCase() === "high") strengthClass = "badge-high";
      if (strength.toLowerCase() === "low") strengthClass = "badge-low";

      const item = document.createElement("div");
      item.className = "issue-item";
      item.innerHTML = `
        <div class="issue-header">
          <span class="issue-name">${escapeHtml(issue.issue_name)}</span>
          <span class="badge-strength ${strengthClass}">${escapeHtml(strength)} Evidence</span>
        </div>
        <p class="issue-summary">${escapeHtml(issue.summary || '')}</p>
      `;
      container.appendChild(item);
    });
  }

  function renderWeatherSummary(weather) {
    const container = document.getElementById("weatherSummaryContent");
    if (!weather || !weather.is_available) {
      container.innerHTML = `<p class="issue-summary">🌤️ Microclimate weather data could not be fetched. Directives based on visual symptoms.</p>`;
      return;
    }

    container.innerHTML = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-1); font-size: 0.9rem;">
        <div><strong>Temperature:</strong> ${weather.temperature_c}°C</div>
        <div><strong>Relative Humidity:</strong> ${weather.humidity_pct}% RH</div>
        <div><strong>48h Rain Forecast:</strong> ${weather.rain_forecast_48h_mm} mm</div>
        <div><strong>Wind Velocity:</strong> ${weather.wind_speed_kmh} km/h</div>
      </div>
      <div style="margin-top: 10px; padding: 8px 12px; background: var(--color-surface); border-radius: var(--radius-sm); border: 1px solid var(--color-border); font-size: 0.85rem; color: var(--color-text-secondary);">
        <strong style="color: var(--color-text-primary);">Microclimate Risk Vector:</strong> ${escapeHtml(weather.risk_factor || 'Normal Field Microclimate')}
      </div>
    `;
  }

  function renderEvidenceMatrix(evidence) {
    const visualList = document.getElementById("visualEvidenceList");
    const textualList = document.getElementById("textualEvidenceList");
    const envList = document.getElementById("environmentalEvidenceList");

    visualList.innerHTML = formatListItems(evidence ? evidence.visual : []);
    textualList.innerHTML = formatListItems(evidence ? evidence.textual : []);
    envList.innerHTML = formatListItems(evidence ? evidence.environmental : []);
  }

  function renderActionSteps(actionWindow) {
    const timingEl = document.getElementById("actionTimingWindow");
    const stepsList = document.getElementById("actionStepsList");

    if (actionWindow && actionWindow.timing_window) {
      timingEl.textContent = actionWindow.timing_window;
    } else {
      timingEl.textContent = "Immediate Field Window";
    }

    const steps = actionWindow ? actionWindow.recommended_steps : [];
    stepsList.innerHTML = formatListItems(steps, "ol");
  }

  function renderDisclaimers(disclaimers) {
    const list = document.getElementById("disclaimersList");
    list.innerHTML = formatListItems(disclaimers || []);
  }

  function formatListItems(arr, tag = "ul") {
    if (!arr || arr.length === 0) return "<li>None recorded</li>";
    return arr.map(item => `<li>${escapeHtml(item)}</li>`).join("");
  }

  function showError(title, message, icon = "⚠️") {
    const resultsSection = document.getElementById("resultsSection");
    const errorCard = document.getElementById("errorCard");
    const pipelineSection = document.getElementById("analysisPipeline");

    if (pipelineSection) pipelineSection.classList.add("hidden");
    resultsSection.classList.add("hidden");
    errorCard.classList.remove("hidden");

    document.getElementById("errorIcon").textContent = icon;
    document.getElementById("errorTitle").textContent = title;
    document.getElementById("errorMessage").textContent = message;

    if (typeof scrollToElementWithHeaderOffset === "function") {
      scrollToElementWithHeaderOffset(errorCard);
    } else {
      errorCard.scrollIntoView({ behavior: "smooth" });
    }
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  return {
    renderResults: renderResults,
    showError: showError
  };
})();
