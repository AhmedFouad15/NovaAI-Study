/* ============================================================================
   NovaAI Checkout Study — Interactive Experiment & Survey Engine (v4.1)
   - Zero privacy hints before checkout
   - Smooth directional page transitions + tactile click ripples
   - Strictly balanced 33/33/33-word checkout screens across Groups 1, 2, 3
   - 50/50 between-subjects progressive Discount Ladder (2% -> 5% -> 10% -> 15%)
   ============================================================================ */

const cfgGlobal = window.STUDY_CONFIG || { SUBMISSION_ENDPOINT: "", STUDY_MODE: "pilot" };
const params = new URLSearchParams(window.location.search);
const isDemoMode = params.has("demo") || params.has("group") || params.has("ladder") || params.has("admin");
const studyMode = params.get("mode") || cfgGlobal.STUDY_MODE || "pilot";

function pickInitialGroup() {
  const g = parseInt(params.get("group"), 10);
  if ([1, 2, 3].includes(g)) return g;
  return Math.floor(Math.random() * 3) + 1;
}

function pickInitialLadder() {
  const l = params.get("ladder");
  if (l === "routine" || l === "health") return l;
  return Math.random() < 0.5 ? "routine" : "health";
}

const state = {
  participant_id: "NA-" + Math.random().toString(36).substring(2, 10).toUpperCase(),
  study_mode: studyMode,
  started_at_iso: new Date().toISOString(),
  started_ms: Date.now(),
  checkout_shown_ms: null,
  checkout_clicked_ms: null,
  group_id: pickInitialGroup(), // 1 = Control (Neutral), 2 = ZKP + Blockchain, 3 = ZKP Benefit
  ladder_half: pickInitialLadder(), // "routine" or "health"
  is_student: null,
  selected_plan: "NovaAI Code & Study",
  selected_price_egp: 250,
  original_price_egp: 500,
  part1: {},
  ladder_step_index: 0,
  wtp_bucket_pct: 0,
  ladder_choices: [],
  demographics: {},
  last_record: null
};

const PLAN_CATALOG = {
  student: [
    {
      name: "NovaAI Code & Study",
      price: 250,
      oldPrice: 500,
      desc: "AI coding, debugging, and writing copilot with unlimited project analysis.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>`
    },
    {
      name: "NovaAI PDF & Exam Prep",
      price: 150,
      oldPrice: 300,
      desc: "Instant lecture summaries, flashcard generation, and smart PDF Q&A.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="13" y2="17" /></svg>`
    },
    {
      name: "NovaAI Cloud Workspace",
      price: 200,
      oldPrice: 400,
      desc: "2 TB high-speed cloud drive, shared team decks, and AI slide studio.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" /></svg>`
    }
  ],
  professional: [
    {
      name: "NovaAI Work & Copilot",
      price: 250,
      oldPrice: 500,
      desc: "AI writing, spreadsheet analysis, and workflow automation for daily work.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></svg>`
    },
    {
      name: "NovaAI Docs & Meetings",
      price: 150,
      oldPrice: 300,
      desc: "Instant contract & PDF summaries, meeting transcripts, and action-item extraction.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="13" y2="17" /></svg>`
    },
    {
      name: "NovaAI Cloud Workspace",
      price: 200,
      oldPrice: 400,
      desc: "2 TB high-speed cloud drive, client file sharing, and AI presentation studio.",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" /></svg>`
    }
  ]
};

const GROUP_LABELS = {
  1: "Control_Neutral",
  2: "ZKP_Blockchain",
  3: "ZKP_Benefit"
};

// Strictly balanced 33/33/33-word messages & 3-row summaries across all 3 conditions
function getConditionConfig(groupId, isStudent) {
  const entityRole = isStudent ? "university student" : "verified member";
  const idLabel = isStudent ? "University & Student ID" : "National / Member ID";
  const idMock = isStudent ? "GIU-2025-XXXX (Mock)" : "EGY-2990-XXXX (Mock)";
  const titleText = isStudent ? "Verify Student Eligibility" : "Verify Member Eligibility";

  if (groupId === 1) {
    return {
      title: titleText,
      tag: "1-Click Portal Verification",
      // 33 words — neutral non-privacy support framing (Tsai et al., 2011 irrelevant-info control)
      message:
        `Confirm your ${entityRole} status to unlock your 50% discount on NovaAI. ` +
        `Your plan includes instant account setup, 24/7 customer support, helpful renewal reminders, ` +
        `and smooth syncing across your laptop, tablet, and phone.`,
      rows: [
        ["Full Name & Date of Birth", "Shared with NovaAI (Mock Profile)"],
        [idLabel, idMock + " — Shared with NovaAI"],
        ["Eligibility Status", isStudent ? "University Student — Shared with NovaAI" : "Verified Member — Shared with NovaAI"]
      ],
      button: "Verify & Activate 50% Discount"
    };
  }

  if (groupId === 2) {
    return {
      title: titleText,
      tag: "Blockchain-Based Zero-Knowledge Proof",
      // 33 words — simple, clear tech + blockchain framing
      message:
        `Powered by Blockchain and Zero-Knowledge Proof (ZKP). ` +
        `Your digital wallet confirms your ${entityRole} status to unlock your 50% discount on NovaAI, ` +
        `while keeping your name, date of birth, and ID number hidden.`,
      rows: [
        ["Full Name & Date of Birth", "Not shared — Hidden (Blockchain ZKP)"],
        [idLabel, "Not shared — Verified via Blockchain Wallet"],
        ["Eligibility Status", isStudent ? "Verified via ZKP: Valid Student" : "Verified via ZKP: Verified Member"]
      ],
      button: "Verify via Blockchain ZKP & Activate"
    };
  }

  // 33 words — plain everyday benefit framing (zero technical jargon)
  return {
    title: titleText,
    tag: "Private 1-Click Verification",
    message:
      `Confirm your ${entityRole} status without sharing your personal details. ` +
      `NovaAI only receives a simple "Yes, eligible" check to unlock your 50% discount. ` +
      `Your name, date of birth, and ID number stay private.`,
    rows: [
      ["Full Name & Date of Birth", "Kept private on your device (Not shared)"],
      [idLabel, "Kept private on your device (Not shared)"],
      ["Eligibility Status", isStudent ? 'Confirmed as "Valid Student" only' : 'Confirmed as "Verified Member" only']
    ],
    button: "Verify Privately & Activate"
  };
}

// Validated 1-7 Likert Blocks adapted from peer-reviewed scales (with embedded attention check)
const LIKERT_BLOCKS = [
  {
    title: "Perceived Privacy Risk",
    items: [
      { id: "risk_1", text: "In general, it would be risky to give my personal information through this NovaAI checkout." },
      { id: "risk_2", text: "There would be high potential for loss associated with providing my personal information through this NovaAI checkout." },
      { id: "risk_3", text: "There would be too much uncertainty associated with providing my personal information through this NovaAI checkout." }
    ]
  },
  {
    title: "Perceived Privacy Control",
    items: [
      { id: "ctrl_1", text: "I believe I have control over who can get access to my personal information during this NovaAI checkout." },
      { id: "ctrl_2", text: "I think I have control over what personal information is disclosed during this NovaAI checkout." },
      { id: "ctrl_3", text: "I believe I have control over how my personal information is used by NovaAI after this checkout." }
    ]
  },
  {
    title: "Perceived Ease of Use (Checkout Screen Shown)",
    items: [
      { id: "ease_1", text: "My interaction with this NovaAI checkout verification is clear and understandable." },
      { id: "ease_2", text: "Completing this NovaAI checkout verification would not require a lot of my mental effort." },
      { id: "attn_check", text: "To confirm you are reading carefully, please select '5' for this statement." },
      { id: "ease_3", text: "I would find this NovaAI checkout verification easy to use." }
    ]
  },
  {
    title: "Brand & Platform Trust",
    items: [
      { id: "trust_1", text: "NovaAI would be trustworthy in handling my personal information." },
      { id: "trust_2", text: "NovaAI would tell the truth and fulfill promises related to how it handles my information." },
      { id: "trust_3", text: "I trust that NovaAI would keep my best interests in mind when dealing with my information." }
    ]
  },
  {
    title: "Simulated Purchase & Transaction Intention",
    items: [
      { id: "buy_1", text: "Given the chance, I intend to use this NovaAI checkout to subscribe." },
      { id: "buy_2", text: "Given the chance, I predict that I would use this NovaAI checkout in the future." },
      { id: "buy_3", text: "If I needed an AI subscription, it is likely that I would transact with NovaAI using this checkout." }
    ]
  }
];

const MANIP_ITEMS = [
  { id: "mc_disclosure", text: "In the checkout screen I saw, NovaAI would receive my personal identifying details (such as my ID number and date of birth)." },
  { id: "mc_blockchain", text: "The checkout screen explicitly mentioned 'Blockchain' or 'Zero-Knowledge' technology." },
  { id: "mc_benefit", text: "The checkout screen clearly explained in plain, everyday language what personal data stays private." }
];

const LADDER_DISCOUNTS = [2, 5, 10, 15];

// ============================================================================
// Tactile Click Ripple + Smooth Choreographed Screen Transitions
// ============================================================================
function attachRipple(el, event) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 0.45;
  const dot = document.createElement("span");
  dot.className = "ripple-dot";
  dot.style.width = `${size}px`;
  dot.style.height = `${size}px`;
  dot.style.left = `${event.clientX - rect.left - size / 2}px`;
  dot.style.top = `${event.clientY - rect.top - size / 2}px`;
  el.appendChild(dot);
  setTimeout(() => dot.remove(), 580);
}

let isSwitchingScreen = false;

function showScreen(targetId, stepNum) {
  const current = document.querySelector(".screen.active");
  const next = document.getElementById(targetId);
  if (!next || current === next || isSwitchingScreen) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("step-label").textContent = `Step ${stepNum} of 6`;
  document.getElementById("progress-fill").style.width = `${Math.round((stepNum / 6) * 100)}%`;

  if (!current || reducedMotion) {
    document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active", "leaving"));
    next.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  isSwitchingScreen = true;
  current.classList.remove("active");
  current.classList.add("leaving");

  setTimeout(() => {
    current.classList.remove("leaving");
    next.classList.add("active");
    isSwitchingScreen = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, 190);
}

function updateDemoBar() {
  if (!isDemoMode) return;
  document.getElementById("demo-bar").classList.remove("hidden");
  document.querySelectorAll("[data-set-group]").forEach((btn) => {
    btn.classList.toggle("active", parseInt(btn.dataset.setGroup, 10) === state.group_id);
  });
  document.querySelectorAll("[data-set-ladder]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.setLadder === state.ladder_half);
  });
}

function renderCheckoutScreen() {
  const cfg = getConditionConfig(state.group_id, state.is_student !== false);

  document.getElementById("banner-perk").textContent = state.selected_plan;
  document.getElementById("mock-url").textContent = "checkout.novaai-demo.example/verify";
  document.getElementById("co-brand").textContent = state.selected_plan;
  document.getElementById("co-plan").textContent =
    state.is_student !== false
      ? "University Student Plan • 50% Discount"
      : "Verified Member Plan • 50% Discount";
  document.getElementById("co-price-old").textContent = `EGP ${state.original_price_egp}`;
  document.getElementById("co-price-now").textContent = `EGP ${state.selected_price_egp}`;

  document.getElementById("co-title").textContent = cfg.title;
  document.getElementById("co-tag").textContent = cfg.tag;
  document.getElementById("co-message").textContent = cfg.message;
  document.getElementById("co-btn-text").textContent = cfg.button;

  document.getElementById("co-btn-spinner").classList.add("hidden");
  document.getElementById("co-btn-check").classList.add("hidden");
  document.getElementById("btn-mock-verify").disabled = false;

  const summaryEl = document.getElementById("co-summary");
  summaryEl.innerHTML = cfg.rows
    .map(
      ([k, v]) =>
        `<div class="summary-row"><span class="summary-key">${k}</span><span class="summary-val">${v}</span></div>`
    )
    .join("");

  // Show interactive random personal-data inputs ONLY in Group 1 Control; hide in ZKP groups
  const idForm = document.getElementById("co-identity-form");
  const isControl = state.group_id === 1;
  idForm.classList.toggle("hidden", !isControl);
  if (isControl) {
    document.getElementById("mock-idnum-label").textContent =
      state.is_student !== false
        ? "University & Student ID Number (Random)"
        : "National / Member ID Number (Random)";
    document.getElementById("mock-idnum").placeholder =
      state.is_student !== false
        ? "e.g., GIU-2025-4821 (any fake ID)"
        : "e.g., EGY-2990-4821 (any fake ID)";
  }

  // Clear mock inputs cleanly on render (nothing entered here is ever saved!)
  [
    "mock-fullname",
    "mock-dob",
    "mock-idnum",
    "mock-email",
    "mock-card-holder",
    "mock-card-num",
    "mock-card-exp",
    "mock-card-cvc"
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  document.getElementById("co-validation-msg").classList.add("hidden");

  state.checkout_shown_ms = Date.now();
}

function buildLikertHTML(items) {
  return items
    .map((item) => {
      const cells = [1, 2, 3, 4, 5, 6, 7]
        .map(
          (val) =>
            `<label class="likert-cell"><input type="radio" name="${item.id}" value="${val}" required /><span>${val}</span></label>`
        )
        .join("");
      return `
        <div class="likert-item">
          <p class="likert-q">${item.text}</p>
          <div class="likert-scale">${cells}</div>
          <div class="likert-anchors"><span>1 = Strongly Disagree</span><span>4 = Neutral</span><span>7 = Strongly Agree</span></div>
        </div>
      `;
    })
    .join("");
}

function renderPart1Questions() {
  document.querySelectorAll(".price-ref").forEach((el) => {
    el.textContent = `EGP ${state.selected_price_egp}/month`;
  });
  document.querySelectorAll(".price-ref-short").forEach((el) => {
    el.textContent = `EGP ${state.selected_price_egp}/mo`;
  });

  document.getElementById("likert-container").innerHTML = LIKERT_BLOCKS.map(
    (block) => `
      <div class="likert-group">
        <div class="likert-group-title">${block.title}</div>
        ${buildLikertHTML(block.items)}
      </div>
    `
  ).join("");

  document.getElementById("manip-container").innerHTML = `
    <div class="likert-group">
      ${buildLikertHTML(MANIP_ITEMS)}
    </div>
  `;
}

function getLadderMeta() {
  if (state.ladder_half === "health") {
    return {
      basePrice: 500,
      scenarioHTML: `
        <h3>CareLink Telehealth &mdash; Confidential Digital Medical Consultation</h3>
        <p>
          Imagine you are booking a <strong>confidential online consultation with a licensed medical specialist</strong>
          (including a digital prescription or lab referral) normally priced at <strong>EGP 500</strong>.
          No home delivery is required. To apply your member rate, choose which checkout you would use:
        </p>
      `,
      stdDesc: "Shares your full name, National ID, date of birth, and member record alongside your medical visit.",
      zkpDesc: "Cryptographically proves 'Eligible Member' only — your name, National ID, and personal record are never linked to your visit."
    };
  }
  return {
    basePrice: state.selected_price_egp,
    scenarioHTML: `
      <h3>NovaAI Plan Renewal &mdash; Routine Digital Subscription</h3>
      <p>
        Imagine you are renewing your <strong>${state.selected_plan}</strong> subscription normally priced at
        <strong>EGP ${state.selected_price_egp}/month</strong>. To confirm your discount eligibility, choose which checkout you would use:
      </p>
    `,
    stdDesc: "Shares your full name, date of birth, and student/member ID with NovaAI to apply the extra discount.",
    zkpDesc: "Cryptographically proves eligibility only — zero personal identifying details are shared with NovaAI."
  };
}

function renderLadderStep(animateStep = false) {
  const meta = getLadderMeta();
  const idx = state.ladder_step_index;
  const pct = LADDER_DISCOUNTS[idx];
  const discountedPrice = Math.round(meta.basePrice * (1 - pct / 100));
  const savings = meta.basePrice - discountedPrice;

  document.getElementById("ladder-scenario-box").innerHTML = meta.scenarioHTML;

  // Secret escalation: never reveal upcoming discount tiers!
  document.getElementById("ladder-prompt").textContent =
    idx === 0
      ? "Which checkout option would you choose for this purchase?"
      : `What if the Standard Checkout offered a ${pct}% discount instead — which option would you choose now?`;

  document.getElementById("std-badge").textContent = `SAVE EGP ${savings} • ${pct}% OFF`;
  document.getElementById("std-price").textContent = `EGP ${discountedPrice}`;
  document.getElementById("std-strike").textContent = `EGP ${meta.basePrice}`;
  document.getElementById("std-desc").textContent = meta.stdDesc;

  document.getElementById("zkp-price").textContent = `EGP ${meta.basePrice}`;
  document.getElementById("zkp-desc").textContent = meta.zkpDesc;

  if (animateStep) {
    const stepArea = document.getElementById("ladder-step-area");
    stepArea.classList.remove("step-animate");
    void stepArea.offsetWidth;
    stepArea.classList.add("step-animate");
  }
}

function scoreQuiz(p1) {
  const isControl = state.group_id === 1;
  const q1Correct = isControl ? p1.quiz_dob === "yes" : p1.quiz_dob === "no";
  const q2Correct = isControl ? p1.quiz_breach === "yes" : p1.quiz_breach === "no";
  const q3Correct = isControl ? p1.quiz_mech === "shared_docs" : p1.quiz_mech === "zkp_proof";
  return (q1Correct ? 1 : 0) + (q2Correct ? 1 : 0) + (q3Correct ? 1 : 0);
}

function buildFinalRecord() {
  const completedMs = Date.now();
  const totalSec = Math.round((completedMs - state.started_ms) / 1000);
  const checkoutViewSec =
    state.checkout_shown_ms && state.checkout_clicked_ms
      ? Math.round((state.checkout_clicked_ms - state.checkout_shown_ms) / 1000)
      : null;

  return {
    participant_id: state.participant_id,
    study_mode: state.study_mode,
    started_at_iso: state.started_at_iso,
    completed_at_iso: new Date(completedMs).toISOString(),
    duration_seconds: totalSec,
    flag_speeder_lt60s: totalSec < 60,
    checkout_view_seconds: checkoutViewSec,
    group_id: state.group_id,
    group_label: GROUP_LABELS[state.group_id],
    ladder_half: state.ladder_half,
    is_student: state.is_student,
    selected_plan: state.selected_plan,
    selected_price_egp: state.selected_price_egp,
    ...state.part1,
    attention_passed: String(state.part1.attn_check) === "5",
    quiz_score_0to3: scoreQuiz(state.part1),
    wtp_bucket_pct: state.wtp_bucket_pct,
    ladder_trace: state.ladder_choices.join(">"),
    ...state.demographics,
    open_comment: ""
  };
}

function recordsToCSV(records) {
  if (!records.length) return "";
  const headers = Object.keys(records[0]);
  const lines = [headers.join(",")];
  for (const rec of records) {
    const row = headers.map((k) => {
      const raw = rec[k] === null || rec[k] === undefined ? "" : String(rec[k]);
      return `"${raw.replace(/"/g, '""')}"`;
    });
    lines.push(row.join(","));
  }
  return lines.join("\n") + "\n";
}

function triggerCSVDownload(csvText, filename) {
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================================
// Event Bindings
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  updateDemoBar();

  // Optional direct screen jump in ?demo=1 mode (e.g., ?demo=1&group=1&step=3)
  if (isDemoMode && params.has("step")) {
    const jump = parseInt(params.get("step"), 10);
    state.is_student = true;
    if (jump === 2) {
      showScreen("screen-screener", 2);
    } else if (jump === 3) {
      renderCheckoutScreen();
      showScreen("screen-checkout", 3);
    } else if (jump === 4) {
      renderPart1Questions();
      showScreen("screen-part1", 4);
    } else if (jump === 5) {
      renderLadderStep(false);
      showScreen("screen-ladder", 5);
    }
  }

  // Subtle tactile ripple on interactive buttons & cards
  document.addEventListener("click", (e) => {
    const target = e.target.closest(".btn-primary, .btn-checkout, .choice-card, .perk-card, .ladder-btn");
    if (target && !target.disabled) {
      attachRipple(target, e);
    }
  });

  // Demo bar switches
  document.querySelectorAll("[data-set-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.group_id = parseInt(btn.dataset.setGroup, 10);
      updateDemoBar();
      if (document.getElementById("screen-checkout").classList.contains("active")) {
        renderCheckoutScreen();
      }
    });
  });

  document.querySelectorAll("[data-set-ladder]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.ladder_half = btn.dataset.setLadder;
      state.ladder_step_index = 0;
      state.wtp_bucket_pct = 0;
      state.ladder_choices = [];
      updateDemoBar();
      if (document.getElementById("screen-ladder").classList.contains("active")) {
        renderLadderStep(true);
      }
    });
  });

  // Screen 1: Consent
  const consentBox = document.getElementById("consent-checkbox");
  const startBtn = document.getElementById("btn-start");
  consentBox.addEventListener("change", () => {
    startBtn.disabled = !consentBox.checked;
  });
  startBtn.addEventListener("click", () => showScreen("screen-screener", 2));

  // Screen 2: Student check + role-tailored NovaAI plan picker
  let perkPicked = false;
  const toCheckoutBtn = document.getElementById("btn-to-checkout");
  const perkGridEl = document.querySelector(".perk-grid");

  function renderPlanCards(isStudentFlag) {
    const plans = isStudentFlag ? PLAN_CATALOG.student : PLAN_CATALOG.professional;
    perkPicked = false;
    toCheckoutBtn.disabled = true;

    perkGridEl.innerHTML = plans
      .map(
        (p) => `
          <button type="button" class="perk-card" data-perk="${p.name}" data-price="${p.price}" data-old-price="${p.oldPrice}">
            <div>
              <div class="card-icon perk-card-icon">${p.icon}</div>
              <span class="perk-name">${p.name}</span>
              <p>${p.desc}</p>
            </div>
            <div class="perk-footer">
              <span class="perk-price">EGP ${p.price}/mo</span>
              <span class="perk-old">EGP ${p.oldPrice}</span>
            </div>
          </button>
        `
      )
      .join("");

    perkGridEl.querySelectorAll("[data-perk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        perkGridEl.querySelectorAll("[data-perk]").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        state.selected_plan = btn.dataset.perk;
        state.selected_price_egp = parseInt(btn.dataset.price, 10) || 250;
        state.original_price_egp = parseInt(btn.dataset.oldPrice, 10) || 500;
        perkPicked = true;
        toCheckoutBtn.disabled = state.is_student === null;
      });
    });
  }

  document.querySelectorAll("[data-student]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-student]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      state.is_student = btn.dataset.student === "yes";
      const wrap = document.getElementById("perk-picker-wrap");
      wrap.classList.remove("hidden");
      wrap.style.animation = "none";
      void wrap.offsetWidth;
      wrap.style.animation = "itemRise 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards";
      document.getElementById("perk-picker-label").textContent = state.is_student
        ? "Pick the fictional NovaAI student plan you would most want to claim (each plan is 50% off):"
        : "Pick the fictional NovaAI professional plan you would most want to claim with a 50% welcome discount:";
      renderPlanCards(state.is_student);
    });
  });

  const preCheckoutModal = document.getElementById("pre-checkout-modal");

  toCheckoutBtn.addEventListener("click", () => {
    preCheckoutModal.classList.remove("hidden");
    document.getElementById("btn-modal-proceed").focus();
  });

  document.getElementById("btn-modal-back").addEventListener("click", () => {
    preCheckoutModal.classList.add("hidden");
  });

  preCheckoutModal.addEventListener("click", (e) => {
    if (e.target === preCheckoutModal) {
      preCheckoutModal.classList.add("hidden");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !preCheckoutModal.classList.contains("hidden")) {
      preCheckoutModal.classList.add("hidden");
    }
  });

  document.getElementById("btn-modal-proceed").addEventListener("click", () => {
    preCheckoutModal.classList.add("hidden");
    renderCheckoutScreen();
    showScreen("screen-checkout", 3);
  });

  const SAMPLE_NAMES = [
    "Karim Tarek",
    "Nour El-Din",
    "Salma Hany",
    "Omar Sherif",
    "Maya Khaled",
    "Youssef Adel",
    "Laila Samir",
    "Tarek Mansour"
  ];

  function pulseFields(els) {
    els.forEach((el) => {
      el.classList.remove("just-filled");
      void el.offsetWidth;
      el.classList.add("just-filled");
    });
  }

  // Screen 3: 1-Click Random Personal Verification Generator (Group 1 Control, never saved!)
  document.getElementById("btn-fill-random-identity").addEventListener("click", () => {
    const name = SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)];
    const dd = String(Math.floor(1 + Math.random() * 28)).padStart(2, "0");
    const mm = String(Math.floor(1 + Math.random() * 12)).padStart(2, "0");
    const yyyy = state.is_student !== false ? Math.floor(2002 + Math.random() * 5) : Math.floor(1988 + Math.random() * 14);
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");

    const elName = document.getElementById("mock-fullname");
    const elDob = document.getElementById("mock-dob");
    const elId = document.getElementById("mock-idnum");
    const elEmail = document.getElementById("mock-email");

    elName.value = name;
    elDob.value = `${dd}/${mm}/${yyyy}`;
    elId.value = state.is_student !== false ? `GIU-2025-${randNum}` : `EGY-2990-${randNum}`;
    elEmail.value = state.is_student !== false ? `${slug}@giu-demo.edu` : `${slug}@mail-demo.example`;

    pulseFields([elName, elDob, elId, elEmail]);
    document.getElementById("co-validation-msg").classList.add("hidden");
  });

  // Screen 3: 1-Click Random Test Credit Card Generator (All 3 groups, never saved!)
  document.getElementById("btn-fill-random-card").addEventListener("click", () => {
    const r4 = () => String(Math.floor(1000 + Math.random() * 9000));
    const mm = String(Math.floor(1 + Math.random() * 12)).padStart(2, "0");
    const yy = String(Math.floor(27 + Math.random() * 5));
    const cvc = String(Math.floor(100 + Math.random() * 900));
    const existingName = document.getElementById("mock-fullname").value.trim();
    const holder = existingName || SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)];

    const cardHolder = document.getElementById("mock-card-holder");
    const cardNum = document.getElementById("mock-card-num");
    const cardExp = document.getElementById("mock-card-exp");
    const cardCvc = document.getElementById("mock-card-cvc");

    cardHolder.value = holder;
    cardNum.value = `4242 ${r4()} ${r4()} ${r4()}`;
    cardExp.value = `${mm}/${yy}`;
    cardCvc.value = cvc;

    pulseFields([cardHolder, cardNum, cardExp, cardCvc]);
    document.getElementById("co-validation-msg").classList.add("hidden");
  });

  // Screen 3: Interactive Verification Spinner -> Checkmark Morph (discards all mock text!)
  const mockVerifyBtn = document.getElementById("btn-mock-verify");
  mockVerifyBtn.addEventListener("click", () => {
    const errEl = document.getElementById("co-validation-msg");
    const isControl = state.group_id === 1;

    if (isControl) {
      const fn = document.getElementById("mock-fullname").value.trim();
      const dob = document.getElementById("mock-dob").value.trim();
      const idn = document.getElementById("mock-idnum").value.trim();
      const eml = document.getElementById("mock-email").value.trim();
      if (!fn || !dob || !idn || !eml) {
        errEl.textContent = "Please fill the Personal Verification section with fake details (or click 'Generate Random') before continuing.";
        errEl.classList.remove("hidden");
        return;
      }
    }

    const cHold = document.getElementById("mock-card-holder").value.trim();
    const cNum = document.getElementById("mock-card-num").value.trim();
    const cExp = document.getElementById("mock-card-exp").value.trim();
    const cCvc = document.getElementById("mock-card-cvc").value.trim();
    if (!cHold || !cNum || !cExp || !cCvc) {
      errEl.textContent = "Please fill the Payment Card section with fake details (or click 'Generate Random') before continuing.";
      errEl.classList.remove("hidden");
      return;
    }

    errEl.classList.add("hidden");

    // Immediately wipe typed mock inputs from DOM so zero user-entered strings linger
    [
      "mock-fullname",
      "mock-dob",
      "mock-idnum",
      "mock-email",
      "mock-card-holder",
      "mock-card-num",
      "mock-card-exp",
      "mock-card-cvc"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });

    state.checkout_clicked_ms = Date.now();
    mockVerifyBtn.disabled = true;
    document.getElementById("co-btn-spinner").classList.remove("hidden");
    document.getElementById("co-btn-text").textContent = "Verifying Eligibility...";
    setTimeout(() => {
      document.getElementById("co-btn-spinner").classList.add("hidden");
      document.getElementById("co-btn-check").classList.remove("hidden");
      document.getElementById("co-btn-text").textContent = "Eligibility Confirmed";
      setTimeout(() => {
        renderPart1Questions();
        showScreen("screen-part1", 4);
      }, 480);
    }, 680);
  });

  // Screen 4: Part 1 Submission
  const part1Form = document.getElementById("form-part1");
  part1Form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(part1Form);
    const data = {};
    for (const [k, v] of fd.entries()) data[k] = v;
    state.part1 = data;
    state.ladder_step_index = 0;
    state.wtp_bucket_pct = 0;
    state.ladder_choices = [];
    renderLadderStep(false);
    showScreen("screen-ladder", 5);
  });

  // Screen 5: Progressive 4-Step Discount Ladder
  document.getElementById("btn-ladder-standard").addEventListener("click", () => {
    const pct = LADDER_DISCOUNTS[state.ladder_step_index];
    state.ladder_choices.push(`std@${pct}`);
    showScreen("screen-demo", 6);
  });

  document.getElementById("btn-ladder-zkp").addEventListener("click", () => {
    const pct = LADDER_DISCOUNTS[state.ladder_step_index];
    state.ladder_choices.push(`zkp@${pct}`);
    state.wtp_bucket_pct = pct;
    if (state.ladder_step_index < LADDER_DISCOUNTS.length - 1) {
      state.ladder_step_index += 1;
      renderLadderStep(true);
    } else {
      showScreen("screen-demo", 6);
    }
  });

  // Screen 6: Demographics & Final Submission
  const demoForm = document.getElementById("form-demo");
  demoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("btn-submit-final");
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="btn-spinner"></span><span>Saving Response...</span>`;

    const fd = new FormData(demoForm);
    const demo = {};
    for (const [k, v] of fd.entries()) demo[k] = v;
    state.demographics = demo;

    const record = buildFinalRecord();
    state.last_record = record;

    const endpoint = (cfgGlobal.SUBMISSION_ENDPOINT || "").trim();
    const syncEl = document.getElementById("sync-status");

    if (endpoint) {
      try {
        await fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(record)
        });
        syncEl.textContent = `Response ID ${record.participant_id} synced securely to the study sheet.`;
      } catch (_) {
        syncEl.textContent = `Response ID ${record.participant_id} recorded.`;
      }
    } else {
      syncEl.textContent = `Response ID ${record.participant_id} recorded (local preview mode — download your single response below if needed).`;
    }

    // Only allow downloading the participant's OWN single response (never bulk/other users' data)
    if (isDemoMode || !endpoint) {
      document.getElementById("export-panel").classList.remove("hidden");
      document.getElementById("response-preview").textContent = JSON.stringify(record, null, 2);
      document.getElementById("btn-download-csv").onclick = () =>
        triggerCSVDownload(recordsToCSV([record]), `novaai_${record.participant_id}.csv`);
    }

    showScreen("screen-thanks", 6);
  });

  // Screen 7: Optional Open-Ended Feedback under Study Debrief
  const commentForm = document.getElementById("form-debrief-comment");
  commentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const textarea = document.getElementById("debrief-comment");
    const statusEl = document.getElementById("comment-status");
    const btn = document.getElementById("btn-send-comment");
    const commentText = textarea.value.trim();

    if (!commentText) {
      statusEl.textContent = "Please write a comment before submitting.";
      return;
    }

    btn.disabled = true;
    btn.textContent = "Saving...";

    if (state.last_record) {
      state.last_record.open_comment = commentText;
      const previewEl = document.getElementById("response-preview");
      if (previewEl && !document.getElementById("export-panel").classList.contains("hidden")) {
        previewEl.textContent = JSON.stringify(state.last_record, null, 2);
        document.getElementById("btn-download-csv").onclick = () =>
          triggerCSVDownload(recordsToCSV([state.last_record]), `novaai_${state.last_record.participant_id}.csv`);
      }
    }

    const endpoint = (cfgGlobal.SUBMISSION_ENDPOINT || "").trim();
    if (endpoint && state.last_record) {
      try {
        await fetch(endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            type: "comment",
            participant_id: state.last_record.participant_id,
            study_mode: state.last_record.study_mode,
            open_comment: commentText
          })
        });
      } catch (_) {}
    }

    // Smoothly minimize the entire comment section into a slim 1-line thank-you bar
    commentForm.classList.add("minimized");
    commentForm.innerHTML = `
      <div class="feedback-thanks">
        <div class="feedback-thanks-icon" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><polyline points="20 6 9 17 4 12" /></svg>
        </div>
        <span>Thank you for sharing your thoughts.</span>
      </div>
    `;
  });
});
