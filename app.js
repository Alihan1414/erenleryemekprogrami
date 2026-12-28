import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  initializeFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBFV68nCxmDKwEL6I46S-ugTMbyK4_PGZY",
  authDomain: "erenleryemek-708eb.firebaseapp.com",
  projectId: "erenleryemek-708eb",
  storageBucket: "erenleryemek-708eb.firebasestorage.app",
  messagingSenderId: "447286732945",
  appId: "1:447286732945:web:47bfd6bd54da5a705d7730",
  measurementId: "G-JHRQB755X7",
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
const rsvpsCol = collection(db, "rsvps");

const ADULT_PRICE = 1000;
const CHILD_PRICE = 500;
const WHATSAPP_NUMBER = "905079781414";
const MAX_GUESTS = 20;
const ORGANIZER_PIN = "1434";
const AUTH_KEY = "erenler_org_unlocked_v1";

const state = {
  status: "attending",
  men: 1,
  women: 0,
  children: 0,
  paymentMethod: "",
};

let entriesCache = [];
let unsubscribeRsvps = null;

// Elements
const guestView = document.getElementById("guestView");
const organizerView = document.getElementById("organizerView");
const guestViewBtn = document.getElementById("guestViewBtn");
const organizerViewBtn = document.getElementById("organizerViewBtn");
const copyLinkBtn = document.getElementById("copyLinkBtn");
const copyLinkText = document.getElementById("copyLinkText");

const menuToggle = document.getElementById("menuToggle");
const menuContent = document.getElementById("menuContent");

const rsvpForm = document.getElementById("rsvpForm");
const submitBtn = document.getElementById("submitBtn");
const guestBreakdownBox = document.getElementById("guestBreakdownBox");
const declinedSupportBox = document.getElementById("declinedSupportBox");
const paymentMethodField = document.getElementById("paymentMethodField");
const ibanBox = document.getElementById("ibanBox");
const copyIbanBtn = document.getElementById("copyIbanBtn");
const ibanText = document.getElementById("ibanText");
const copyRecipientBtn = document.getElementById("copyRecipientBtn");
const recipientText = document.getElementById("recipientText");
const menCount = document.getElementById("menCount");
const womenCount = document.getElementById("womenCount");
const childrenCount = document.getElementById("childrenCount");
const calcFormula = document.getElementById("calcFormula");
const calcPrice = document.getElementById("calcPrice");
const totalSummary = document.getElementById("totalSummary");
const formFeedback = document.getElementById("formFeedback");

const passwordGate = document.getElementById("passwordGate");
const passwordForm = document.getElementById("passwordForm");
const organizerPassword = document.getElementById("organizerPassword");
const passwordError = document.getElementById("passwordError");
const organizerDashboard = document.getElementById("organizerDashboard");

const statTotalForms = document.getElementById("statTotalForms");
const statTotalPeople = document.getElementById("statTotalPeople");
const statBreakdown = document.getElementById("statBreakdown");
const statDeclined = document.getElementById("statDeclined");
const statTotalAmount = document.getElementById("statTotalAmount");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const rsvpTableBody = document.getElementById("rsvpTableBody");
const emptyState = document.getElementById("emptyState");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const logoutBtn = document.getElementById("logoutBtn");

function formatTL(amount) {
  return `${Number(amount || 0).toLocaleString("tr-TR")} ₺`;
}

function showFeedback(message, type) {
  formFeedback.textContent = message;
  formFeedback.className = `feedback-msg ${type}`;
  formFeedback.hidden = false;
}

function calculateAmount(men, women, children) {
  return (men + women) * ADULT_PRICE + children * CHILD_PRICE;
}

function updateGuestCounters() {
  const adults = state.men + state.women;
  const total = adults + state.children;
  const amount = calculateAmount(state.men, state.women, state.children);
  menCount.textContent = state.men;
  womenCount.textContent = state.women;
  childrenCount.textContent = state.children;
  if (state.children > 0) {
    calcFormula.textContent = `${adults} Yetişkin + ${state.children} Çocuk`;
  } else {
    calcFormula.textContent = `${total} Kişi × ${formatTL(ADULT_PRICE)}`;
  }
  calcPrice.textContent = formatTL(amount);
  totalSummary.textContent = `${total} Kişi (${state.men} Bay, ${state.women} Bayan, ${state.children} Çocuk)`;
}

function startLiveSync() {
  if (unsubscribeRsvps) return;
  const q = query(rsvpsCol, orderBy("createdAtMs", "desc"));
  unsubscribeRsvps = onSnapshot(
    q,
    (snapshot) => {
      entriesCache = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderDashboard();
    },
    (err) => {
      console.error("Firestore okuma hatası:", err);
      emptyState.textContent =
        "Veritabanına bağlanılamadı. Firestore Database'in oluşturulduğundan ve kuralların açık olduğundan emin olun.";
      emptyState.hidden = false;
    }
  );
}

function stopLiveSync() {
  if (unsubscribeRsvps) {
    unsubscribeRsvps();
    unsubscribeRsvps = null;
  }
}

function switchView(view) {
  if (view === "organizer") {
    guestView.hidden = true;
    organizerView.hidden = false;
    guestViewBtn.classList.remove("active");
    organizerViewBtn.classList.add("active");

    if (sessionStorage.getItem(AUTH_KEY) === "1") {
      passwordGate.hidden = true;
      organizerDashboard.hidden = false;
      startLiveSync();
      renderDashboard();
    } else {
      passwordGate.hidden = false;
      organizerDashboard.hidden = true;
      passwordError.hidden = true;
      organizerPassword.value = "";
      setTimeout(() => organizerPassword.focus(), 50);
    }
  } else {
    guestView.hidden = false;
    organizerView.hidden = true;
    guestViewBtn.classList.add("active");
    organizerViewBtn.classList.remove("active");
  }
}

// Navigation
guestViewBtn.addEventListener("click", () => switchView("guest"));
organizerViewBtn.addEventListener("click", () => switchView("organizer"));

// Copy Link
copyLinkBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    copyLinkText.textContent = "Kopyalandı!";
  } catch {
    copyLinkText.textContent = "Kopyalanamadı";
  }
  setTimeout(() => {
    copyLinkText.textContent = "Linki Kopyala";
  }, 1800);
});

// Menu Accordion
menuToggle.addEventListener("click", () => {
  const expanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!expanded));
  menuContent.hidden = expanded;
});

function updateSubmitButtonState() {
  if (state.status === "declined") {
    submitBtn.disabled = false;
  } else {
    submitBtn.disabled = !state.paymentMethod;
  }
}

// Radio cards (Katılım Durumu)
document.querySelectorAll(".radio-card[data-status]").forEach((card) => {
  card.addEventListener("click", () => {
    const value = card.dataset.status;
    state.status = value;
    document.querySelectorAll(".radio-card[data-status]").forEach((c) => {
      c.classList.toggle("selected", c.dataset.status === value);
    });
    guestBreakdownBox.hidden = value !== "attending";
    declinedSupportBox.hidden = value !== "declined";
    paymentMethodField.hidden = value !== "attending";
    updateSubmitButtonState();
  });
});

// Payment Method cards
document.querySelectorAll(".payment-card").forEach((card) => {
  card.addEventListener("click", () => {
    const value = card.dataset.payment;
    state.paymentMethod = value;
    document.querySelectorAll(".payment-card").forEach((c) => {
      c.classList.toggle("selected", c.dataset.payment === value);
    });
    ibanBox.hidden = value !== "Online Ödeme";
    updateSubmitButtonState();
  });
});

// Copy IBAN (button + direct click on text)
async function copyTextWithFeedback(text, labelEl, defaultLabel) {
  try {
    await navigator.clipboard.writeText(text);
    labelEl.textContent = "Kopyalandı!";
  } catch {
    labelEl.textContent = "Kopyalanamadı";
  }
  setTimeout(() => {
    labelEl.textContent = defaultLabel;
  }, 1800);
}

copyIbanBtn.addEventListener("click", () =>
  copyTextWithFeedback(ibanText.textContent.trim(), copyIbanBtn, "Kopyala")
);
ibanText.addEventListener("click", () =>
  copyTextWithFeedback(ibanText.textContent.trim(), copyIbanBtn, "Kopyala")
);

copyRecipientBtn.addEventListener("click", () =>
  copyTextWithFeedback(recipientText.textContent.trim(), copyRecipientBtn, "Kopyala")
);
recipientText.addEventListener("click", () =>
  copyTextWithFeedback(recipientText.textContent.trim(), copyRecipientBtn, "Kopyala")
);

// Tap-to-copy inside Declined Support box
document.querySelectorAll(".tap-copy").forEach((el) => {
  el.addEventListener("click", () => {
    const hint = el.querySelector(".tap-hint");
    copyTextWithFeedback(el.dataset.copy, hint, "(kopyala)");
  });
});

// Step buttons
document.querySelectorAll(".step-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    const delta = Number(btn.dataset.delta);
    const total = state.men + state.women + state.children;

    if (delta > 0 && total >= MAX_GUESTS) return;
    if (delta < 0 && state[target] <= 0) return;
    if (delta < 0 && total <= 1) return;

    state[target] += delta;
    updateGuestCounters();
  });
});

// RSVP Submit
rsvpForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formFeedback.hidden = true;

  const fullName = document.getElementById("fullName").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const note = document.getElementById("note").value.trim();

  if (!fullName) {
    showFeedback("Lütfen ad soyad bilginizi giriniz.", "error");
    return;
  }
  if (!phone) {
    showFeedback("Lütfen telefon numaranızı giriniz.", "error");
    return;
  }

  if (state.status === "attending" && !state.paymentMethod) {
    showFeedback("Lütfen bir ödeme şekli seçiniz (Online Ödeme veya Post ile Ödeme).", "error");
    return;
  }

  const isAttending = state.status === "attending";
  const men = isAttending ? state.men : 0;
  const women = isAttending ? state.women : 0;
  const children = isAttending ? state.children : 0;
  const total = men + women + children;
  const amount = calculateAmount(men, women, children);
  const paymentMethod = isAttending ? state.paymentMethod : "-";

  const entry = {
    fullName,
    phone,
    status: state.status,
    men,
    women,
    children,
    total,
    amount,
    paymentMethod,
    note,
    createdAt: new Date().toLocaleString("tr-TR"),
    createdAtMs: Date.now(),
  };

  const wpLines = [
    `Yeni Katılım Bildirimi (15.01.2027)`,
    `Ad Soyad: ${fullName}`,
    `Telefon: ${phone}`,
    `Durum: ${isAttending ? "Katılacak" : "Katılamayacak"}`,
    isAttending
      ? `Kişi: ${total} (${men} Bay, ${women} Bayan, ${children} Çocuk - 12 yaş altı)`
      : null,
    isAttending ? `Toplam Tutar: ${formatTL(amount)}` : null,
    isAttending ? `Ödeme Şekli: ${paymentMethod}` : null,
    note ? `Not: ${note}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const wpUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(wpLines)}`;

  const originalBtnHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span>Gönderiliyor...</span>`;
  submitBtn.style.opacity = "0.75";
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), 8000)
    );
    await Promise.race([addDoc(rsvpsCol, entry), timeoutPromise]);

    rsvpForm.reset();
    state.status = "attending";
    state.men = 1;
    state.women = 0;
    state.children = 0;
    state.paymentMethod = "";
    document.querySelectorAll(".radio-card[data-status]").forEach((c) => {
      c.classList.toggle("selected", c.dataset.status === "attending");
    });
    document.querySelectorAll(".payment-card").forEach((c) => {
      c.classList.remove("selected");
    });
    guestBreakdownBox.hidden = false;
    declinedSupportBox.hidden = true;
    paymentMethodField.hidden = false;
    ibanBox.hidden = true;
    updateGuestCounters();

    window.location.href = wpUrl;
  } catch (err) {
    console.error("Firestore kayıt hatası:", err);
    showFeedback(
      err.message === "timeout"
        ? "Bağlantı zaman aşımına uğradı. Lütfen reklam engelleyiciyi kapatıp veya farklı bir ağdan tekrar deneyiniz."
        : "Kayıt gönderilemedi. Firestore veritabanının oluşturulduğundan ve kuralların açık olduğundan emin olun.",
      "error"
    );
    formFeedback.scrollIntoView({ behavior: "smooth", block: "center" });
  } finally {
    submitBtn.innerHTML = originalBtnHtml;
    submitBtn.style.opacity = "1";
    updateSubmitButtonState();
  }
});

// Organizer Password
passwordForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (organizerPassword.value.trim() === ORGANIZER_PIN) {
    sessionStorage.setItem(AUTH_KEY, "1");
    passwordError.hidden = true;
    passwordGate.hidden = true;
    organizerDashboard.hidden = false;
    startLiveSync();
    renderDashboard();
  } else {
    passwordError.hidden = false;
  }
});

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem(AUTH_KEY);
  stopLiveSync();
  switchView("guest");
});

function getFilteredEntries() {
  const queryText = searchInput.value.trim().toLowerCase();
  const filter = statusFilter.value;
  return entriesCache.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    if (!queryText) return true;
    return (
      (item.fullName || "").toLowerCase().includes(queryText) ||
      (item.phone || "").toLowerCase().includes(queryText) ||
      (item.note || "").toLowerCase().includes(queryText)
    );
  });
}

function renderDashboard() {
  const all = entriesCache;
  const attending = all.filter((e) => e.status === "attending");
  const declined = all.filter((e) => e.status === "declined");

  const sumMen = attending.reduce((s, e) => s + (e.men || 0), 0);
  const sumWomen = attending.reduce((s, e) => s + (e.women || 0), 0);
  const sumChildren = attending.reduce((s, e) => s + (e.children || 0), 0);
  const sumPeople = sumMen + sumWomen + sumChildren;
  const sumAmount = attending.reduce((s, e) => s + (e.amount || 0), 0);

  statTotalForms.textContent = all.length;
  statTotalPeople.textContent = sumPeople;
  statBreakdown.textContent = `${sumMen} Bay • ${sumWomen} Bayan • ${sumChildren} Çocuk`;
  statDeclined.textContent = declined.length;
  statTotalAmount.textContent = formatTL(sumAmount);

  const rows = getFilteredEntries();
  rsvpTableBody.innerHTML = "";
  emptyState.textContent = "Henüz kayıt bulunmuyor.";
  emptyState.hidden = rows.length > 0;

  rows.forEach((item) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${escapeHtml(item.fullName)}</strong></td>
      <td>${escapeHtml(item.phone)}</td>
      <td><span class="badge ${item.status}">${item.status === "attending" ? "Katılacak" : "Katılamayacak"}</span></td>
      <td>${item.men || 0}</td>
      <td>${item.women || 0}</td>
      <td>${item.children || 0}</td>
      <td><strong>${item.total || 0}</strong></td>
      <td>${formatTL(item.amount)}</td>
      <td>${escapeHtml(item.note || "-")}</td>
      <td>${escapeHtml(item.createdAt || "")}</td>
      <td><button type="button" class="delete-btn" data-id="${item.id}">Sil</button></td>
    `;
    rsvpTableBody.appendChild(tr);
  });

  rsvpTableBody.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await deleteDoc(doc(db, "rsvps", btn.dataset.id));
      } catch (err) {
        console.error("Silme hatası:", err);
      }
    });
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

searchInput.addEventListener("input", renderDashboard);
statusFilter.addEventListener("change", renderDashboard);

exportCsvBtn.addEventListener("click", () => {
  const header = ["Ad Soyad", "Telefon", "Durum", "Bay", "Bayan", "Cocuk", "Toplam", "Tutar", "Not", "Tarih"];
  const lines = [
    header.join(";"),
    ...entriesCache.map((e) =>
      [
        e.fullName,
        e.phone,
        e.status === "attending" ? "Katılacak" : "Katılamayacak",
        e.men || 0,
        e.women || 0,
        e.children || 0,
        e.total || 0,
        e.amount || 0,
        (e.note || "").replaceAll(";", ",").replaceAll("\n", " "),
        e.createdAt || "",
      ].join(";")
    ),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "erenler-katilim-listesi.csv";
  a.click();
  URL.revokeObjectURL(url);
});

updateGuestCounters();
