// src/pages/user/UserDashboard.jsx
import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import UserDashboardTutorial from "./UserDashboardTutorial";
const API = import.meta.env.VITE_API_URL;
export function saveUser(userData) {
  if (!userData) { localStorage.removeItem("mgshop_user"); return; }
  if (userData._sessionOnly) {
    sessionStorage.setItem("mgshop_user", JSON.stringify(userData));
  } else {
    localStorage.setItem("mgshop_user", JSON.stringify(userData));
  }
}
export function loadSavedUser() {
  try {
    const ls = localStorage.getItem("mgshop_user");
    if (ls) return JSON.parse(ls);
    const ss = sessionStorage.getItem("mgshop_user");
    if (ss) return JSON.parse(ss);
  } catch { /* ignore */ }
  return null;
}

export function clearSavedUser() {
  localStorage.removeItem("mgshop_user");
  sessionStorage.removeItem("mgshop_user");
}

const isMobileDevice = () =>
  /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);

const PAYMENT_MODES = [
  {
    value: "orange", label: "Orange Money", numero: "037 33 397 16", couleur: "#f97316",
    ussdMobile: (_total, _userId) => `tel:%23144%233*2%23`,
    ussdLabel: "Ouvrir Orange Money",
  },
  {
    value: "telma", label: "MVola (Telma)", numero: "038 26 134 58", couleur: "#10b981",
    ussdMobile: (total, userId) => `tel:%23111*1*2*0382613458*${Math.round(total)}*2*${userId}%23`,
    ussdLabel: "Payer via MVola",
  },
  {
    value: "airtel", label: "Airtel Money", numero: "033 04 477 63", couleur: "#ef4444",
    ussdMobile: (total, _userId) => `tel:*436*2*1*1*0330447763*0330447763*${Math.round(total)}*2%23`,
    ussdLabel: "Payer via Airtel Money",
  },
];

const STATUS_LABELS = {
  pending:               { label: "En attente de paiement", color: "bg-yellow-100 text-yellow-700" },
  awaiting_confirmation: { label: "Vérification en cours",  color: "bg-blue-100 text-blue-700"    },
  paid:                  { label: "Payé",                    color: "bg-green-100 text-green-700"  },
  ready_for_pickup:      { label: "Prête à récupérer",       color: "bg-purple-100 text-purple-700"},
  picked_up:             { label: "Récupérée",               color: "bg-teal-100 text-teal-700"   },
  not_picked_up:         { label: "Non récupérée",           color: "bg-orange-100 text-orange-700"},
  rejected:              { label: "Refusé",                  color: "bg-red-100 text-red-700"     },
  cancelled:             { label: "Annulée",                 color: "bg-gray-100 text-gray-500"   },
};

const fetchJson = async (input, init) => {
  const response = await fetch(input, init);
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || "Erreur réseau");
  return data;
};

const toAr = (value) => Number(value || 0).toFixed(2);

const getProductInfo = (product, cart = []) => {
  const prix = Number(product?.prix || 0);
  const dispo = product?.stock_dispo ?? product?.stock ?? 0;
  const cartItem = cart.find(i => i.id === product?.id);
  const qty = cartItem?.qty ?? 0;
  const atMax = qty >= dispo;
  const epuise = dispo === 0;
  const promo = product?.promotion_active && product?.prix_original
    ? Math.round((1 - prix / Number(product.prix_original)) * 100)
    : 0;
  return { prix, dispo, qty, atMax, epuise, promo };
};

// ─────────────────────────────────────────────────────────────────────────────
// Icônes SVG (toutes conservées)
// ─────────────────────────────────────────────────────────────────────────────
const IcoSearch   = () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="M9.5 16q-2.725 0-4.612-1.888T3 9.5t1.888-4.612T9.5 3t4.613 1.888T16 9.5q0 1.1-.35 2.075T14.7 13.3l5.6 5.6q.275.275.275.7t-.275.7t-.7.275t-.7-.275l-5.6-5.6q-.75.6-1.725.95T9.5 16m0-2q1.875 0 3.188-1.312T14 9.5t-1.312-3.187T9.5 5T6.313 6.313T5 9.5t1.313 3.188T9.5 14"/></svg>;
const IcoCart     = () => <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 32 32"><path fill="currentColor" d="M4 7a1 1 0 0 0 0 2h2.22l2.624 10.5c.223.89 1.02 1.5 1.937 1.5h12.47c.903 0 1.67-.6 1.907-1.47L27.75 10h-2.094l-2.406 9H10.78L8.157 8.5A1.984 1.984 0 0 0 6.22 7zm18 14c-1.645 0-3 1.355-3 3s1.355 3 3 3s3-1.355 3-3s-1.355-3-3-3m-9 0c-1.645 0-3 1.355-3 3s1.355 3 3 3s3-1.355 3-3s-1.355-3-3-3m-3 16c.564 0 1 .436 1 1s-.436 1-1 1s-1-.436-1-1s.436-1 1-1m9 0c.564 0 1 .436 1 1s-.436 1-1 1s-1-.436-1-1s.436-1 1-1"/></svg>;
const IcoBox      = () => <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 48 48"><g fill="none" stroke="currentColor" strokeWidth="4"><path strokeLinejoin="round" d="M6 15h36l-2 27H8z" fillRule="evenodd"/><path strokeLinecap="round" strokeLinejoin="round" d="M16 19V6h16v13"/><path strokeLinecap="round" d="M16 34h16"/></g></svg>;
const IcoShop     = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 15 15"><path fill="currentColor" d="M1.5 2.5V2a.5.5 0 0 0-.49.402zm12 0l.49-.098A.5.5 0 0 0 13.5 2zm1 5V8a.5.5 0 0 0 .49-.598zm-14 0l-.49-.098A.5.5 0 0 0 .5 8zm3 3H3v.5h.5zm8 0v.5h.5v-.5zM0 15h15v-1H0zm1-7.5v7h1v-7zm12 0v7h1v-7zM1.5 3h12V2h-12zm11.51-.402l1 5l.98-.196l-1-5zM14.5 7H.5v1h14zM.99 7.598l1-5l-.98-.196l-1 5zM1 1h13V0H1zm2 6.5v3h1v-3zm.5 3.5h8v-1h-8zm8.5-.5v-3h-1v3z"/></svg>;
const IcoPin      = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.4 4.656-2.85 6.14a16.4 16.4 0 0 1-1.853 1.615c-.594.446-1.952 1.282-1.952 1.282a1.71 1.71 0 0 1-1.69 0a21 21 0 0 1-1.952-1.282A16.4 16.4 0 0 1 7.35 15.64C5.9 14.156 4.5 12.068 4.5 9.5A7.5 7.5 0 0 1 12 2" opacity="0.3"/><path fill="currentColor" d="M12 7.5c-1.54 0-2.502 1.667-1.732 3c.357.619 1.017 1 1.732 1c1.54 0 2.502-1.667 1.732-3A2 2 0 0 0 12 7.5"/></svg>;
const IcoClock    = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="M15.098 12.634L13 11.423V7a1 1 0 0 0-2 0v5a1 1 0 0 0 .5.866l2.598 1.5a1 1 0 1 0 1-1.732M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2m0 18a8 8 0 1 1 8-8a8.01 8.01 0 0 1-8 8"/></svg>;
const IcoCheck    = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>;
const IcoAlert    = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10-4.48 10-10S17.52 2 12 2m1 15h-2v-2h2zm0-4h-2V7h2z"/></svg>;
const IcoX        = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12z"/></svg>;
const IcoSpinner  = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" style={{animation:"spin 1s linear infinite"}}><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2m0 18a8 8 0 1 1 8-8a8.01 8.01 0 0 1-8 8"/><path fill="currentColor" d="M12 6v2a4 4 0 0 1 0 8v2a6 6 0 0 0 0-12"/></svg>;
const IcoReady    = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="m17.577 4.432l-2-1.05C13.822 2.461 12.944 2 12 2s-1.822.46-3.578 1.382l-2 1.05C4.318 5.536 3.242 6.1 2.638 7.072L12 12l9.362-4.927c-.606-.973-1.68-1.537-3.785-2.641"/></svg>;
const IcoSearch2  = () => <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24"><path fill="currentColor" d="M9.5 16q-2.725 0-4.612-1.888T3 9.5t1.888-4.612T9.5 3t4.613 1.888T16 9.5q0 1.1-.35 2.075T14.7 13.3l5.6 5.6q.275.275.275.7t-.275.7t-.7.275t-.7-.275l-5.6-5.6q-.75.6-1.725.95T9.5 16m0-2q1.875 0 3.188-1.312T14 9.5t-1.312-3.187T9.5 5T6.313 6.313T5 9.5t1.313 3.188T9.5 14"/></svg>;
const IcoEmpty    = () => <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24"><path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V5h14z" opacity="0.3"/></svg>;
const IcoOrders   = () => <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24"><path fill="currentColor" d="M8.422 20.618C10.178 21.54 11.056 22 12 22V12L2.638 7.073l-.04.067C2 8.154 2 9.417 2 11.942v.117c0 2.524 0 3.787.597 4.801c.598 1.015 1.674 1.58 3.825 2.709z"/><path fill="currentColor" d="m17.577 4.432l-2-1.05C13.822 2.461 12.944 2 12 2c-.945 0-1.822.46-3.578 1.382l-2 1.05C4.318 5.536 3.242 6.1 2.638 7.072L12 12l9.362-4.927c-.606-.973-1.68-1.537-3.785-2.641" opacity="0.7"/><path fill="currentColor" d="m21.403 7.14l-.041-.067L12 12v10c.944 0 1.822-.46 3.578-1.382l2-1.05c2.151-1.129 3.227-1.693 3.825-2.708c.597-1.014.597-2.277.597-4.8v-.117c0-2.525 0-3.788-.597-4.802" opacity="0.5"/></svg>;
const IcoStar     = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2L9.19 8.63L2 9.24l5.46 4.73L5.82 21z"/></svg>;
const IcoArrow    = () => <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M10 6L8.59 7.41L13.17 12l-4.58 4.59L10 18l6-6z"/></svg>;
const IcoChevUp   = () => <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6l-6 6z"/></svg>;
const IcoChevDown = () => <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6l-6-6z"/></svg>;
const IcoPackage  = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="m17.577 4.432l-2-1.05C13.822 2.461 12.944 2 12 2s-1.822.46-3.578 1.382l-2 1.05C4.318 5.536 3.242 6.1 2.638 7.072L12 12l9.362-4.927c-.606-.973-1.68-1.537-3.785-2.641"/></svg>;
const IcoPhone    = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>;
const IcoDesktop  = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V8l8 5 8-5v10zm-8-7L4 6h16z"/></svg>;
const IcoLogout   = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>;
const IcoLink     = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>;
const IcoSparkle  = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L9.5 8.5H2l6.25 4.5L6 21l6-4.5L18 21l-2.25-8L22 8.5h-7.5z"/></svg>;
const IcoBrain    = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M19.88 18.47c.44-.7.7-1.51.7-2.39c0-2.49-2.01-4.5-4.5-4.5s-4.5 2.01-4.5 4.5s2.01 4.5 4.49 4.5c.88 0 1.7-.26 2.39-.7L21.58 23L23 21.58zm-3.8.11a2.5 2.5 0 0 1 0-5a2.5 2.5 0 0 1 0 5m-.36-8.5c-.74.02-1.45.18-2.1.45l-.55-.83l-3.8 6.18l-3.01-3.52l-3.63 5.81L1 17l5-8l3 3.5L13 6zm2.59.5c-.64-.28-1.33-.45-2.05-.49L21.38 2L23 3.18z"/></svg>;

// ─── styles d'animation globaux injectés une seule fois ──────────────────
const GLOBAL_STYLES = `
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes scaleIn {
    from { opacity: 0; transform: scale(0.96); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes pulse-soft {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.6; }
  }
  .animate-fadeInUp  { animation: fadeInUp  0.3s ease both; }
  .animate-fadeIn    { animation: fadeIn    0.25s ease both; }
  .animate-scaleIn   { animation: scaleIn   0.25s ease both; }
  .animate-pulse-soft { animation: pulse-soft 1.5s ease infinite; }
  .grid-animated > * {
    animation: fadeInUp 0.3s ease both;
  }
  .grid-animated > *:nth-child(1) { animation-delay: 0ms; }
  .grid-animated > *:nth-child(2) { animation-delay: 30ms; }
  .grid-animated > *:nth-child(3) { animation-delay: 60ms; }
  .grid-animated > *:nth-child(4) { animation-delay: 90ms; }
  .grid-animated > *:nth-child(5) { animation-delay: 120ms; }
  .grid-animated > *:nth-child(6) { animation-delay: 150ms; }
  .grid-animated > *:nth-child(7) { animation-delay: 180ms; }
  .grid-animated > *:nth-child(8) { animation-delay: 210ms; }
`;

// ─────────────────────────────────────────────────────────────────────────────
// Hook : injection du style une seule fois
// ─────────────────────────────────────────────────────────────────────────────
function useGlobalStyles() {
  useEffect(() => {
    const id = "mgshop-global-styles";
    if (!document.getElementById(id)) {
      const el = document.createElement("style");
      el.id = id;
      el.textContent = GLOBAL_STYLES;
      document.head.appendChild(el);
    }
  }, []);
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook : debounce
// ─────────────────────────────────────────────────────────────────────────────
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─────────────────────────────────────────────────────────────────────────────
// Compte à rebours
// ─────────────────────────────────────────────────────────────────────────────
function CountdownTimer({ secondes, onExpire }) {
  const [reste, setReste] = useState(secondes);
  useEffect(() => { setReste(secondes); }, [secondes]);
  useEffect(() => {
    if (reste <= 0) { onExpire && onExpire(); return; }
    const t = setTimeout(() => setReste(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [reste, onExpire]);

  if (reste <= 0) return (
    <div className="flex items-center gap-2 text-red-600 font-bold text-sm bg-red-50 rounded-xl px-3 py-2 border-2 border-red-300">
      <IcoX /><span>Commande expirée — annulation en cours...</span>
    </div>
  );
  const mins = Math.floor(reste / 60), secs = reste % 60;
  const urgence = reste <= 60, alerte = reste <= 120;
  const TOTAL = 300, pct = Math.min(100, Math.round((reste / TOTAL) * 100));
  const couleurBarre = urgence ? "bg-red-500" : alerte ? "bg-orange-400" : "bg-amber-400";
  const couleurTexte = urgence ? "text-red-600" : alerte ? "text-orange-600" : "text-amber-700";
  const couleurBord  = urgence ? "border-red-300 bg-red-50" : alerte ? "border-orange-200 bg-orange-50" : "border-amber-200 bg-amber-50";

  return (
    <div className={"rounded-xl p-3 space-y-2 border-2 " + couleurBord}>
      <div className="flex items-center justify-between">
        <div className={"flex items-center gap-1.5 text-sm font-semibold " + couleurTexte}>
          <IcoClock /><span>Temps restant pour payer</span>
        </div>
        <span className={"font-black text-2xl tabular-nums tracking-tight " + couleurTexte + (urgence ? " animate-pulse" : "")}>
          {String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0")}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div className={"h-2 rounded-full transition-all duration-1000 " + couleurBarre} style={{ width: pct + "%" }} />
      </div>
      {urgence && (
        <p className={"text-xs font-semibold " + couleurTexte}>
          ⚡ Moins d'une minute ! Payez maintenant sinon la commande sera annulée.
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bouton USSD
// ─────────────────────────────────────────────────────────────────────────────
function UssdPayButton({ modeInfo, total, userId, mobile }) {
  const isMobile = mobile ?? isMobileDevice();
  const href = modeInfo.ussdMobile(total, userId);
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: modeInfo.couleur }}>
      <div className="p-4 text-white space-y-1">
        <p className="font-bold text-base">{modeInfo.label}</p>
        <p className="text-sm opacity-90">Envoyez au : <strong>{modeInfo.numero}</strong></p>
        <p className="font-black text-xl">{parseFloat(total).toFixed(2)} Ar</p>
      </div>
      {mobile ? (
        <a href={href}
          className="flex items-center justify-center gap-2 w-full bg-black/20 hover:bg-black/30 active:bg-black/40 transition py-3 text-white font-bold text-sm">
          <IcoPhone />{modeInfo.ussdLabel}
        </a>
      ) : (
        <div className="bg-black/15 px-4 py-3 flex items-center gap-2 text-white text-sm">
          <IcoDesktop />Payez depuis votre téléphone au <strong className="ml-1">{modeInfo.numero}</strong>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton loader pour les grilles
// ─────────────────────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl overflow-hidden border border-gray-100 animate-pulse">
      <div className="w-full h-28 bg-gray-200"></div>
      <div className="p-2.5 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-3/4"></div>
        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        <div className="h-7 bg-gray-100 rounded-lg w-full mt-2"></div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Tuile de catégorie (pour l'écran "sans préférences")
// ─────────────────────────────────────────────────────────────────────────────
function CategoryTile({ cat, produits, onSelect, onTrack }) {
  const sample = produits.filter(p => p.category_id === cat.id).slice(0, 3);
  return (
    <div
      onClick={() => { onTrack(cat.id); onSelect(cat.id); }}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-200 cursor-pointer group"
    >
      {/* mini-grille de 3 images */}
      <div className="grid grid-cols-3 h-20">
        {[0, 1, 2].map(i => (
          <div key={i} className="overflow-hidden">
            {sample[i]?.image ? (
              <img
                src={sample[i].image}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ background: cat.couleur + "20" }}>
                <span className="text-gray-300 text-xs"><IcoBox /></span>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: cat.couleur }}></span>
          <span className="font-semibold text-sm text-gray-800">{cat.nom}</span>
        </div>
        <span className="text-xs text-gray-400">{cat.nb_produits} articles</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Barre de préférences IA (affiche les top catégories détectées)
// ─────────────────────────────────────────────────────────────────────────────
function PreferenceBar({ topCategories, onCatClick }) {
  if (!topCategories || topCategories.length === 0) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-gray-400 flex items-center gap-1"><IcoBrain />Vos préférences :</span>
      {topCategories.map(cat => (
        <button
          key={cat.id}
          onClick={() => onCatClick(cat.id)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white transition-all hover:opacity-80 active:scale-95"
          style={{ background: cat.couleur }}
        >
          {cat.nom}
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Modale détail produit (avec produits similaires)
// ─────────────────────────────────────────────────────────────────────────────
function ProductModal({ product, cart, onClose, onAdd, onDecrease, userId, onOpenOther }) {
  const [shop,      setShop]      = useState(null);
  const [similaires, setSimilaires] = useState([]);
  const [loadShop,  setLoadShop]  = useState(true);
  const [loadSim,   setLoadSim]   = useState(true);

  useEffect(() => {
    if (!product) return;
    setShop(null); setSimilaires([]); setLoadShop(true); setLoadSim(true);

    // Track vue
    fetch(`${API}/products/interact`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, product_id: product.id, action: "vue" }),
    }).catch(() => {});

    // Charger boutique
    fetch(`${API}/shops/${product.shop_id}`)
      .then(r => r.json())
      .then(d => setShop(d))
      .catch(() => {})
      .finally(() => setLoadShop(false));

    // Charger similaires via TF-IDF cosinus
    fetch(`${API}/products/${product.id}/similaires?n=4&user_id=${userId}`)
      .then(r => r.json())
      .then(d => setSimilaires(Array.isArray(d?.similaires) ? d.similaires : []))
      .catch(() => {})
      .finally(() => setLoadSim(false));
  }, [product?.id, userId]);

  if (!product) return null;
  const { prix, dispo, qty, atMax, epuise, promo } = getProductInfo(product, cart);

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[95vh] flex flex-col animate-scaleIn" onClick={e => e.stopPropagation()}>
        <div className="relative flex-shrink-0">
          {product.image
            ? <img src={product.image} alt={product.nom} className="w-full h-52 sm:h-72 object-cover" />
            : <div className="w-full h-52 sm:h-72 bg-gradient-to-br from-indigo-50 to-purple-100 flex items-center justify-center text-indigo-300"><IcoBox /></div>
          }
          <button onClick={onClose} className="absolute top-3 right-3 w-9 h-9 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center text-xl transition">×</button>
          {promo > 0 && <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">-{promo}%</span>}
          {epuise && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><span className="bg-white text-gray-800 font-bold text-base px-6 py-2 rounded-full">Stock épuisé</span></div>}
        </div>
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          <div>
            {product.category_nom && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium text-white inline-block mb-2" style={{ background: product.category_couleur || "#6366f1" }}>{product.category_nom}</span>
            )}
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">{product.nom}</h2>
            {product.sku && <p className="text-xs text-gray-400 mt-0.5">SKU : {product.sku}</p>}
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-bold text-indigo-700">{prix.toFixed(2)} Ar</span>
            {promo > 0 && <span className="text-base text-gray-400 line-through">{parseFloat(product.prix_original).toFixed(2)} Ar</span>}
          </div>
          {product.badges && product.badges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.badges.map((b, i) => <span key={i} className="bg-orange-100 text-orange-700 text-xs px-3 py-1 rounded-full font-medium">{b}</span>)}
            </div>
          )}
          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {product.tags.map((t, i) => <span key={i} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded font-medium">#{t}</span>)}
            </div>
          )}
          {product.description && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-1">Description</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className={"w-2 h-2 rounded-full flex-shrink-0 " + (epuise ? "bg-red-500" : dispo <= 5 ? "bg-orange-400" : "bg-green-500")}></span>
            <span className={"text-sm font-medium " + (epuise ? "text-red-600" : dispo <= 5 ? "text-orange-600" : "text-green-600")}>
              {epuise ? "Rupture de stock" : dispo <= 5 ? `Plus que ${dispo} en stock !` : `${dispo} en stock`}
            </span>
          </div>
          {loadShop ? (
            <div className="bg-gray-50 rounded-xl p-4 h-16 animate-pulse"></div>
          ) : shop && (
            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              {shop.logo
                ? <img src={shop.logo} alt={shop.nom} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                : <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-400 flex-shrink-0"><IcoShop /></div>
              }
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate">{shop.nom}</p>
                {shop.description && <p className="text-xs text-gray-500 line-clamp-1">{shop.description}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{shop.nb_produits} produits disponibles</p>
              </div>
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium flex-shrink-0">Vérifié</span>
            </div>
          )}

          {/* Produits similaires TF-IDF */}
          {!loadSim && similaires.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <IcoLink />
                <h3 className="text-sm font-bold text-gray-800">Articles similaires</h3>
                <span className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">IA cosinus</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {similaires.map(sp => {
                  const spDispo = sp.stock_dispo ?? sp.stock;
                  const spInCart = cart.find(i => i.id === sp.id);
                  return (
                    <div key={sp.id}
                      onClick={() => onOpenOther && onOpenOther(sp)}
                      className="bg-gray-50 rounded-xl p-3 cursor-pointer hover:bg-indigo-50 transition">
                      {sp.image
                        ? <img src={sp.image} alt={sp.nom} className="w-full h-16 object-cover rounded-lg mb-2" />
                        : <div className="w-full h-16 bg-indigo-50 rounded-lg mb-2 flex items-center justify-center text-indigo-200"><IcoBox /></div>
                      }
                      <p className="text-xs font-semibold text-gray-800 line-clamp-2 mb-1">{sp.nom}</p>
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-indigo-600">{parseFloat(sp.prix).toFixed(2)} Ar</p>
                        <span className="text-xs text-gray-400">{Math.round(sp.similarity * 100)}% similaire</span>
                      </div>
                      {spDispo > 0 && !spInCart && (
                        <button onClick={e => { e.stopPropagation(); onAdd(sp); }}
                          className="mt-2 w-full py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 text-xs font-semibold rounded-lg transition">
                          + Ajouter
                        </button>
                      )}
                      {spDispo === 0 && <p className="mt-2 text-xs text-center text-red-400">Épuisé</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {loadSim && (
            <div className="grid grid-cols-2 gap-2">
              {[0,1,2,3].map(i => (
                <div key={i} className="bg-gray-50 rounded-xl p-3 animate-pulse">
                  <div className="w-full h-16 bg-gray-200 rounded-lg mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-3/4 mb-1"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-4 border-t bg-white flex-shrink-0">
          {qty > 0 ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 flex-1 bg-gray-50 rounded-xl p-2">
                <button onClick={() => onDecrease(product.id)} className="w-9 h-9 rounded-full bg-white shadow hover:shadow-md transition flex items-center justify-center font-bold text-lg text-gray-700">−</button>
                <span className="flex-1 text-center font-bold text-lg text-indigo-700">{qty}</span>
                <button onClick={() => onAdd(product)} disabled={atMax} className={"w-9 h-9 rounded-full shadow transition flex items-center justify-center font-bold text-lg " + (atMax ? "bg-gray-100 text-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white")}>+</button>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">Sous-total</p>
                <p className="font-bold text-indigo-700">{(prix * qty).toFixed(2)} Ar</p>
              </div>
            </div>
          ) : (
            <button onClick={() => { if (!epuise) onAdd(product); }} disabled={epuise}
              className={"w-full py-3.5 rounded-xl font-bold text-base transition " + (epuise ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white")}>
              {epuise ? "Stock épuisé" : `Ajouter au panier — ${prix.toFixed(2)} Ar`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Petite carte produit
// ─────────────────────────────────────────────────────────────────────────────
function MiniCard({ product, cart, onAdd, onDecrease, onOpenDetail }) {
  const { prix, dispo, qty, atMax, epuise, promo } = getProductInfo(product, cart);

  return (
    <div onClick={() => onOpenDetail(product)}
      className="bg-white rounded-xl overflow-hidden border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-200 cursor-pointer group flex flex-col">
      <div className="relative overflow-hidden">
        {product.image
          ? <img src={product.image} alt={product.nom} className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300" />
          : <div className="w-full h-28 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center text-indigo-200"><IcoBox /></div>
        }
        {product.category_nom && (
          <span className="absolute top-1.5 left-1.5 text-white font-semibold rounded-md px-1.5 py-0.5" style={{ background: product.category_couleur || "#6366f1", fontSize: "9px" }}>{product.category_nom}</span>
        )}
        {promo > 0 && <span className="absolute top-1.5 right-1.5 bg-red-500 text-white font-bold rounded-md px-1.5 py-0.5" style={{ fontSize: "9px" }}>-{promo}%</span>}
        {dispo > 0 && dispo <= 3 && <span className="absolute bottom-1.5 right-1.5 bg-orange-500 text-white font-bold rounded-md px-1.5 py-0.5" style={{ fontSize: "9px" }}>{dispo} restants</span>}
        {epuise && <div className="absolute inset-0 bg-black/40 flex items-center justify-center"><span className="bg-white/90 text-gray-700 font-bold rounded-md px-2 py-0.5" style={{ fontSize: "10px" }}>Épuisé</span></div>}
      </div>
      <div className="p-2.5 flex flex-col gap-1.5 flex-1">
        <p className="text-xs font-semibold text-gray-800 leading-tight line-clamp-2">{product.nom}</p>
        <p className="text-indigo-700 font-black text-sm mt-auto">{prix.toFixed(2)} Ar</p>
        <div onClick={e => e.stopPropagation()}>
          {qty > 0 ? (
            <div className="flex items-center gap-1 bg-indigo-50 rounded-lg p-1">
              <button onClick={() => onDecrease(product.id)} className="w-6 h-6 rounded-md bg-white shadow-sm flex items-center justify-center font-bold text-gray-600 text-sm">−</button>
              <span className="flex-1 text-center font-bold text-xs text-indigo-700">{qty}</span>
              <button onClick={() => onAdd(product)} disabled={atMax} className={"w-6 h-6 rounded-md flex items-center justify-center font-bold text-sm " + (atMax ? "bg-gray-100 text-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white")}>+</button>
            </div>
          ) : (
            <button onClick={() => { if (!epuise) onAdd(product); }} disabled={epuise}
              className={"w-full py-1.5 rounded-lg text-xs font-bold transition " + (epuise ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95")}>
              {epuise ? "Épuisé" : "+ Ajouter"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Panel panier
// ─────────────────────────────────────────────────────────────────────────────
function CartPanel({ cart, pickupLocs, paymentMode, pickupId, total, totalItems,
                     loading, onAdd, onDecrease, onRemove, onPickup, onPayMode,
                     onOrder, onClose, isMobile }) {
  return (
    <div className={"flex flex-col h-full " + (isMobile ? "max-h-[85vh]" : "")}>
      <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-gray-900">Panier</h2>
          {totalItems > 0 && <span className="bg-indigo-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{totalItems}</span>}
        </div>
        {isMobile && <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>}
      </div>
      {cart.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-8 space-y-2 text-center px-4">
          <span className="text-indigo-200"><IcoCart /></span>
          <p className="text-sm text-gray-400">Votre panier est vide.</p>
          <p className="text-xs text-gray-300">Cliquez sur un produit pour l'ajouter</p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-50 px-4">
            {cart.map(item => {
              const itemPrix = parseFloat(item.prix);
              const atMax    = item.qty >= (item.stock_dispo ?? item.stock);
              return (
                <div key={item.id} className="py-3">
                  <div className="flex justify-between items-start mb-1.5">
                    <p className="text-sm font-medium flex-1 pr-2 leading-tight">{item.nom}</p>
                    <p className="text-sm font-bold text-indigo-700 whitespace-nowrap">{(itemPrix * item.qty).toFixed(2)} Ar</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">{itemPrix.toFixed(2)} Ar/u</span>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => onDecrease(item.id)} className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 transition flex items-center justify-center font-bold text-gray-700">−</button>
                      <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                      <button onClick={() => onAdd(item)} disabled={atMax} className={"w-7 h-7 rounded-lg transition flex items-center justify-center font-bold " + (atMax ? "bg-gray-100 text-gray-300 cursor-not-allowed" : "bg-indigo-100 hover:bg-indigo-200 text-indigo-700")}>+</button>
                      <button onClick={() => onRemove(item.id)} className="text-red-300 hover:text-red-500 transition ml-1 text-xl leading-none">×</button>
                    </div>
                  </div>
                  {atMax && <p className="text-xs text-orange-500 mt-1 text-right">Max ({item.stock_dispo ?? item.stock})</p>}
                </div>
              );
            })}
          </div>
          <div className="border-t p-4 space-y-3 flex-shrink-0 bg-white">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gray-700">Total</span>
              <span className="text-xl font-black text-indigo-700">{total.toFixed(2)} Ar</span>
            </div>
            {pickupLocs.length > 0 && (
              <div>
                <label className="text-xs text-gray-500 block mb-1 font-semibold uppercase tracking-wide">Lieu de récupération *</label>
                <select value={pickupId} onChange={e => onPickup(e.target.value)}
                  className={"w-full border-2 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 " + (!pickupId ? "border-orange-300" : "border-gray-200")}>
                  <option value="">Où nous retrouvons-nous ?</option>
                  {pickupLocs.map(l => <option key={l.id} value={l.id}>{l.nom + (l.horaires ? " · " + l.horaires : "")}</option>)}
                </select>
                {pickupId && (
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <IcoPin />
                    <span>{pickupLocs.find(l => l.id === parseInt(pickupId))?.adresse || ""}</span>
                  </p>
                )}
              </div>
            )}
            <div>
              <label className="text-xs text-gray-500 block mb-1 font-semibold uppercase tracking-wide">Paiement</label>
              <select value={paymentMode} onChange={e => onPayMode(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300">
                {PAYMENT_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <button onClick={onOrder} disabled={loading}
              className={"w-full py-3.5 rounded-xl font-bold transition text-sm " + (loading ? "bg-gray-300 text-gray-500 cursor-not-allowed" : "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95")}>
              {loading ? "Création..." : `Commander · ${total.toFixed(2)} Ar`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Soumission référence paiement inline
// ─────────────────────────────────────────────────────────────────────────────
function SubmitRefInline({ orderId, userId, onSuccess, onError }) {
  const [ref,     setRef]     = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!ref.trim()) { onError("Entrez votre référence"); return; }
    setLoading(true);
    try {
      const r = await fetch(`${API}/orders/${orderId}/submit-ref`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, payment_ref: ref.trim() }),
      });
      const d = await r.json();
      if (!r.ok) { onError(d.error); return; }
      onSuccess();
    } catch { onError("Erreur serveur"); }
    finally   { setLoading(false); }
  };
  return (
    <div className="flex gap-2">
      <input value={ref} onChange={e => setRef(e.target.value)}
        placeholder="Référence de paiement..."
        className="flex-1 border-2 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-indigo-400" />
      <button onClick={submit} disabled={loading || !ref.trim()}
        className={"px-4 py-2 rounded-xl text-sm font-semibold text-white transition " + (loading || !ref.trim() ? "bg-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700")}>
        {loading ? "..." : "Envoyer"}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function UserDashboard({ user, onLogout }) {
  useGlobalStyles();

  const [tab, setTab]                 = useState("shop");
  const [products, setProducts]       = useState([]);
  const [categories, setCategories]   = useState([]);
  const [pickupLocs, setPickupLocs]   = useState([]);
  const [cart, setCart]               = useState([]);
  const [myOrders, setMyOrders]       = useState([]);
  const [paymentMode, setPaymentMode] = useState("orange");
  const [pickupId, setPickupId]       = useState("");
  const [message, setMessage]         = useState("");
  const [error, setError]             = useState("");
  const [loading, setLoading]         = useState(false);
  const [search, setSearch]           = useState("");
  const [activeCat, setActiveCat]     = useState(null);

  // ── État suggestions IA ──────────────────────────────────────────────────
  const [suggestions,    setSuggestions]    = useState([]);
  const [topCategories,  setTopCategories]  = useState([]);
  const [hasPreferences, setHasPreferences] = useState(false);
  const [showSugg,       setShowSugg]       = useState(true);
  const [suggLoading,    setSuggLoading]    = useState(false);

  // ── État analytics ──────────────────────────────────────────────────────
  const [analyticsData,  setAnalyticsData]  = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // ── État chargements ────────────────────────────────────────────────────
  const [initialLoading, setInitialLoading] = useState(true);
  const [gridKey,        setGridKey]        = useState(0); // force re-render animé

  // ── Modales ─────────────────────────────────────────────────────────────
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [payModal,        setPayModal]        = useState(null);
  const [payRef,          setPayRef]          = useState("");
  const [payLoading,      setPayLoading]      = useState(false);
  const [cartOpen,        setCartOpen]        = useState(false);

  // ── Tutoriel ────────────────────────────────────────────────────────────
  const [tutorialOpen,    setTutorialOpen]    = useState(() => {
    // Temporairement forcer l'affichage pour tester
    console.log("Tutorial init - forcing display for testing");
    return true;
  });

  // ── Refs pour éviter les appels en double ────────────────────────────────
  const suggTimeoutRef = useRef(null);

  const debouncedSearch = useDebounce(search, 300);
  const mobileDevice = useMemo(isMobileDevice, []);
  const searchTerm = useMemo(() => debouncedSearch.trim().toLowerCase(), [debouncedSearch]);

  const filtered = useMemo(() => products.filter(p =>
    (activeCat === null || p.category_id === activeCat) &&
    p.nom.toLowerCase().includes(searchTerm)
  ), [products, activeCat, searchTerm]);

  const total = useMemo(() => cart.reduce((sum, item) => sum + Number(item.prix) * item.qty, 0), [cart]);
  const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const nbActifs = useMemo(() => myOrders.filter(o => ["pending", "awaiting_confirmation"].includes(o.status)).length, [myOrders]);
  const activeCategory = useMemo(() => categories.find(c => c.id === activeCat), [categories, activeCat]);

  // ── Nettoyage des messages ───────────────────────────────────────────────
  useEffect(() => {
    if (!message && !error) return;
    const t = setTimeout(() => { setMessage(""); setError(""); }, 6000);
    return () => clearTimeout(t);
  }, [message, error]);

  // ── Rechargement des suggestions (avec debounce) ─────────────────────────
  const reloadSuggestions = useCallback((delay = 400) => {
    if (suggTimeoutRef.current) clearTimeout(suggTimeoutRef.current);
    suggTimeoutRef.current = setTimeout(async () => {
      setSuggLoading(true);
      try {
        const d = await fetchJson(`${API}/products/suggestions?user_id=${user.id}&n=8`);
        if (Array.isArray(d?.suggestions)) {
          setSuggestions(d.suggestions);
          setHasPreferences(!!d.has_preferences);
          setTopCategories(Array.isArray(d.top_categories) ? d.top_categories : []);
          setGridKey(k => k + 1); // déclenche l'animation de grille
        }
      } catch { /* silencieux */ }
      finally { setSuggLoading(false); }
    }, delay);
  }, [user.id]);

  // ── Chargement initial ───────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (user.role !== "user") return;
    setInitialLoading(true);
    try {
      const [prods, cats, locs, sugg] = await Promise.all([
        fetchJson(`${API}/products?user_id=${user.id}`),
        fetchJson(`${API}/categories`),
        fetchJson(`${API}/pickup-locations`),
        fetchJson(`${API}/products/suggestions?user_id=${user.id}&n=8`),
      ]);
      setProducts(Array.isArray(prods) ? prods : []);
      setCategories(Array.isArray(cats) ? cats : []);
      setPickupLocs(Array.isArray(locs) ? locs : []);
      if (Array.isArray(sugg?.suggestions)) {
        setSuggestions(sugg.suggestions);
        setHasPreferences(!!sugg.has_preferences);
        setTopCategories(Array.isArray(sugg.top_categories) ? sugg.top_categories : []);
      }
    } catch { setError("Impossible de charger les données"); }
    finally  { setInitialLoading(false); }
  }, [user.id, user.role]);

  const loadOrders = useCallback(async () => {
    try {
      const d = await fetchJson(`${API}/orders/mine?user_id=${user.id}`);
      setMyOrders(Array.isArray(d) ? d : []);
    } catch { /* silencieux */ }
  }, [user.id]);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const d = await fetchJson(`${API}/products/ia-stats?user_id=${user.id}`);
      setAnalyticsData(d);
    } catch (e) {
      setError("Impossible de charger les statistiques");
    } finally {
      setAnalyticsLoading(false);
    }
  }, [user.id]);

  // ── Track produit (fire & forget + reload suggestions différé) ────────────
  const track = useCallback((productId, action) => {
    fetch(`${API}/products/interact`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, product_id: productId, action }),
    })
    .then(() => {
      // Recharger les suggestions après l'interaction (délai pour laisser le backend calculer)
      reloadSuggestions(600);
    })
    .catch(() => {});
  }, [user.id, reloadSuggestions]);

  // ── Track catégorie ───────────────────────────────────────────────────────
  const trackCat = useCallback((catId) => {
    fetch(`${API}/categories/interact`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: user.id, category_id: catId }),
    })
    .then(() => reloadSuggestions(400))
    .catch(() => {});
  }, [user.id, reloadSuggestions]);

  // ── Gestion du tutoriel ────────────────────────────────────────────────────
  const handleCloseTutorial = () => {
    console.log("Closing tutorial");
    setTutorialOpen(false);
    localStorage.setItem("mgshop_tutorial_closed", "true");
  };

  const handleReopenTutorial = () => {
    setTutorialOpen(true);
    localStorage.removeItem("mgshop_tutorial_closed");
  };

  useEffect(() => { loadData(); loadOrders(); }, [loadData, loadOrders]);

  // ── Polling commandes quand onglet actif ─────────────────────────────────
  useEffect(() => {
    if (tab !== "orders") return;
    const interval = setInterval(() => loadOrders(), 30000);
    return () => clearInterval(interval);
  }, [tab, loadOrders]);

  // ── Nettoyage des timeouts ────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (suggTimeoutRef.current) clearTimeout(suggTimeoutRef.current);
    };
  }, []);

  // ── Ajout au panier (avec track auto) ────────────────────────────────────
  const addToCart = useCallback((product) => {
    setCart(prev => {
      const dispo    = product.stock_dispo ?? product.stock;
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        if (existing.qty >= dispo) return prev;
        return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...product, prix: parseFloat(product.prix), qty: 1 }];
    });
    track(product.id, "panier");
  }, [track]);

  const decreaseQty = useCallback((productId) => {
    setCart(prev =>
      prev.map(i => i.id === productId ? { ...i, qty: i.qty - 1 } : i).filter(i => i.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart(prev => prev.filter(i => i.id !== productId));
  }, []);

  // ── Ouverture d'un produit (track vue + reload suggestions) ───────────────
  const openDetail = useCallback((product) => {
    setSelectedProduct(product);
    // track vue est fait dans ProductModal.useEffect pour éviter le double appel
  }, []);

  // ── Fermeture de la modale (reload suggestions après fermeture) ──────────
  const closeDetail = useCallback(() => {
    setSelectedProduct(null);
    reloadSuggestions(300);
  }, [reloadSuggestions]);

  // ── Changement de catégorie ───────────────────────────────────────────────
  const handleCatChange = useCallback((catId) => {
    const next = activeCat === catId ? null : catId;
    setActiveCat(next);
    if (next !== null) {
      trackCat(catId);
    }
  }, [activeCat, trackCat]);

  // ── Commande ─────────────────────────────────────────────────────────────
  const handleCreateOrder = useCallback(async () => {
    setMessage(""); setError("");
    if (cart.length === 0) { setError("Votre panier est vide"); return; }
    if (pickupLocs.length > 0 && !pickupId) { setError("Veuillez choisir un lieu de récupération"); return; }
    setLoading(true);
    try {
      const d = await fetchJson(`${API}/orders`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id, payment_mode: paymentMode,
          pickup_location_id: pickupId ? parseInt(pickupId) : null,
          items: cart.map(i => ({ product_id: i.id, quantity: i.qty })),
        }),
      });
      cart.forEach(i => track(i.id, "achat"));
      reloadSuggestions(800);
      setPayModal({ order_id: d.order_id, total: d.total, payment_mode: d.payment_mode });
      setPayRef(""); setCart([]); setPickupId(""); setCartOpen(false); loadData();
    } catch (err) { setError(err?.message || "Erreur serveur"); }
    finally   { setLoading(false); }
  }, [cart, paymentMode, pickupId, pickupLocs.length, user.id, track, loadData, reloadSuggestions]);

  const handleSubmitRef = async () => {
    if (!payRef.trim()) { setError("Entrez votre référence"); return; }
    setPayLoading(true);
    try {
      const d = await fetchJson(`${API}/orders/${payModal.order_id}/submit-ref`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id, payment_ref: payRef.trim() }),
      });
      setMessage("Référence envoyée ! L'admin va vérifier votre paiement.");
      setPayModal(null); loadOrders();
    } catch (err) { setError(err?.message || "Erreur serveur"); }
    finally   { setPayLoading(false); }
  };

  const handleCancel = async (orderId) => {
    if (!window.confirm("Annuler cette commande ?")) return;
    try {
      const d = await fetchJson(`${API}/orders/${orderId}/cancel`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id }),
      });
      setMessage(d.message); loadOrders(); loadData();
    } catch (err) { setError(err?.message || "Erreur serveur"); }
  };

  const handleLogout = () => { clearSavedUser(); onLogout && onLogout(); };

  if (user.role !== "user") return <div className="text-red-500 text-center mt-10 text-2xl">Accès refusé</div>;

  // ─── Rendu ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">

      {/* Modale produit */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          cart={cart}
          onClose={closeDetail}
          onAdd={addToCart}
          onDecrease={decreaseQty}
          userId={user.id}
          onOpenOther={(p) => { setSelectedProduct(p); }}
        />
      )}

      {/* Panier mobile */}
      {cartOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40 animate-fadeIn" onClick={() => setCartOpen(false)}></div>
          <div className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl shadow-2xl animate-fadeInUp" style={{ maxHeight: "85vh" }}>
            <CartPanel cart={cart} pickupLocs={pickupLocs} paymentMode={paymentMode}
              pickupId={pickupId} total={total} totalItems={totalItems} loading={loading}
              onAdd={addToCart} onDecrease={decreaseQty} onRemove={removeFromCart}
              onPickup={setPickupId} onPayMode={setPaymentMode}
              onOrder={handleCreateOrder} onClose={() => setCartOpen(false)} isMobile={true} />
          </div>
        </>
      )}

      {/* Modale paiement */}
      {payModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5 animate-scaleIn">
            <h2 className="text-xl font-bold text-gray-800">Effectuer le paiement</h2>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-500">Commande #{payModal.order_id}</p>
              <p className="text-2xl font-bold text-indigo-700">{parseFloat(payModal.total).toFixed(2)} Ar</p>
            </div>
            <UssdPayButton
              modeInfo={PAYMENT_MODES.find(m => m.value === payModal.payment_mode) || PAYMENT_MODES[0]}
              total={payModal.total} userId={user.id} mobile={mobileDevice} />
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Référence obtenue après paiement</label>
              <input value={payRef} onChange={e => setPayRef(e.target.value)}
                placeholder="Ex: MGP-20240322-XXXXX"
                className="w-full border-2 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-400 font-mono" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setPayModal(null); setMessage("Payez puis soumettez votre référence dans Mes commandes."); loadOrders(); }}
                className="flex-1 py-3 rounded-xl border-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
                Payer plus tard
              </button>
              <button onClick={handleSubmitRef} disabled={payLoading || !payRef.trim()}
                className={"flex-1 py-3 rounded-xl text-sm font-semibold text-white transition " + (payLoading || !payRef.trim() ? "bg-gray-300 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700")}>
                {payLoading ? "Envoi..." : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <header className="bg-white border-b border-gray-100 px-4 sm:px-6 py-3 flex justify-between items-center sticky top-0 z-30">
        <div className="flex items-center gap-1">
          <span className="text-xl font-black text-indigo-700 tracking-tight">MG</span>
          <span className="text-xl font-light text-gray-400">Shop</span>
        </div>
        <nav className="flex items-center gap-1 sm:gap-4">
          <button onClick={() => setTab("shop")}
            className={"flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition text-xs font-semibold " + (tab === "shop" ? "text-indigo-600 bg-indigo-50" : "text-gray-400 hover:text-gray-700 hover:bg-gray-50")}>
            <IcoPackage /><span className="hidden sm:block">Boutique</span>
          </button>
          <button onClick={() => { setTab("orders"); loadOrders(); }}
            className={"relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition text-xs font-semibold " + (tab === "orders" ? "text-indigo-600 bg-indigo-50" : "text-gray-400 hover:text-gray-700 hover:bg-gray-50")}>
            <IcoBox /><span className="hidden sm:block">Commandes</span>
            {nbActifs > 0 && (
              <span className="absolute top-0.5 right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold" style={{ fontSize: "9px" }}>{nbActifs}</span>
            )}
          </button>
          <button onClick={() => { setTab("analytics"); loadAnalytics(); }}
            className={"flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition text-xs font-semibold " + (tab === "analytics" ? "text-indigo-600 bg-indigo-50" : "text-gray-400 hover:text-gray-700 hover:bg-gray-50")}>
            <IcoBrain /><span className="hidden sm:block">Analytics</span>
          </button>
          <button onClick={() => setCartOpen(o => !o)}
            className={"relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition text-xs font-semibold lg:hidden " + (cartOpen ? "text-indigo-600 bg-indigo-50" : "text-gray-400 hover:text-gray-700 hover:bg-gray-50")}>
            <IcoCart /><span className="hidden sm:block">Panier</span>
            {totalItems > 0 && (
              <span className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center font-bold" style={{ fontSize: "9px" }}>{totalItems}</span>
            )}
          </button>
          <span className="hidden sm:flex items-center gap-2 text-sm text-gray-500 ml-2">
            Bonjour <strong className="text-gray-800">{user.nom}</strong>
          </span>
          <button onClick={handleReopenTutorial}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition"
            title="Afficher le tutoriel">
            <span>❓</span><span className="hidden sm:block">Tutoriel</span>
          </button>
          <button onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
            title="Se déconnecter">
            <IcoLogout /><span className="hidden sm:block">Déconnexion</span>
          </button>
        </nav>
      </header>

      {error   && <div className="bg-red-50 border-l-4 border-red-500 text-red-700 py-2.5 px-5 text-sm animate-fadeIn">{error}</div>}
      {message && <div className="bg-green-50 border-l-4 border-green-500 text-green-700 py-2.5 px-5 text-sm animate-fadeIn">{message}</div>}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB BOUTIQUE                                                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === "shop" && (
        <div className="max-w-7xl mx-auto px-4 py-5 flex gap-6 items-start">
          <section className="flex-1 min-w-0 space-y-5">

            {/* Barre de recherche */}
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><IcoSearch /></span>
              <input
                placeholder="Rechercher un produit..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-2xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
              )}
            </div>

            {/* Catégories dynamiques */}
            {categories.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Explorer par catégorie</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setActiveCat(null)}
                    className={"flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all " + (activeCat === null ? "bg-gray-900 text-white shadow" : "bg-white text-gray-600 border border-gray-200 hover:border-gray-400")}>
                    <IcoShop /><span>Tout voir</span>
                  </button>
                  {categories.map(c => (
                    <button
                      key={c.id}
                      onClick={() => handleCatChange(c.id)}
                      className={"flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all " + (activeCat === c.id ? "text-white shadow" : "bg-white text-gray-600 border hover:shadow-sm")}
                      style={activeCat === c.id ? { background: c.couleur } : { borderColor: c.couleur + "60" }}>
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.couleur }}></span>
                      <span>{c.nom}</span>
                      {c.nb_produits > 0 && (
                        <span className={"text-xs px-1.5 py-0.5 rounded-full " + (activeCat === c.id ? "bg-white/25" : "bg-gray-100 text-gray-500")}>{c.nb_produits}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Contenu principal selon état ── */}
            {initialLoading ? (
              /* Skeleton de chargement initial */
              <div className="space-y-4">
                <div className="h-5 bg-gray-200 rounded w-48 animate-pulse"></div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
                </div>
              </div>
            ) : debouncedSearch ? (
              /* ── Mode recherche ── */
              <div className="space-y-3 animate-fadeIn">
                <p className="text-sm text-gray-500">
                  {filtered.length === 0
                    ? `Aucun résultat pour « ${debouncedSearch} »`
                    : `${filtered.length} résultat${filtered.length > 1 ? "s" : ""} pour « ${debouncedSearch} »`}
                </p>
                {filtered.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-5xl mb-3 flex justify-center text-gray-200"><IcoSearch2 /></p>
                    <p className="text-gray-400 text-sm">Essayez un autre mot-clé</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 grid-animated" key={debouncedSearch}>
                    {filtered.map(p => (
                      <MiniCard key={p.id} product={p} cart={cart} onAdd={addToCart} onDecrease={decreaseQty} onOpenDetail={openDetail} />
                    ))}
                  </div>
                )}
              </div>
            ) : activeCat !== null ? (
              /* ── Mode catégorie filtrée ── */
              <div className="space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700">
                    {filtered.length} produit{filtered.length > 1 ? "s" : ""} —{" "}
                    <span style={{ color: activeCategory?.couleur }}>
                      {activeCategory?.nom}
                    </span>
                  </p>
                  <button onClick={() => setActiveCat(null)} className="text-xs text-gray-400 hover:text-gray-600">
                    <span className="flex items-center gap-1">Tout voir<IcoArrow /></span>
                  </button>
                </div>
                {filtered.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-4xl mb-3 flex justify-center text-gray-200"><IcoEmpty /></p>
                    <p className="text-gray-400 text-sm">Aucun produit dans cette catégorie</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 grid-animated" key={`cat-${activeCat}`}>
                    {filtered.map(p => (
                      <MiniCard key={p.id} product={p} cart={cart} onAdd={addToCart} onDecrease={decreaseQty} onOpenDetail={openDetail} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* ── Mode accueil : suggestions IA ── */
              <div className="space-y-4">

                {/* En-tête suggestions */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs shadow-sm text-white">
                      <IcoStar />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">
                        {hasPreferences ? "Sélectionnés pour vous" : "Découvrez notre boutique"}
                      </h3>
                      <p className="text-xs text-gray-400">
                        {hasPreferences ? "Personnalisé par notre IA" : "Explorez et l'IA s'adapte à vos goûts"}
                      </p>
                    </div>
                    <span className="text-xs bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-2 py-0.5 rounded-full font-bold shadow-sm">IA</span>
                    {suggLoading && (
                      <span className="text-xs text-indigo-400 flex items-center gap-1 animate-pulse-soft">
                        <IcoSpinner />Mise à jour...
                      </span>
                    )}
                  </div>
                  <button onClick={() => setShowSugg(p => !p)} className="text-xs text-gray-400 hover:text-indigo-500 transition font-medium">
                    {showSugg
                      ? <span className="flex items-center gap-1">Masquer<IcoChevUp /></span>
                      : <span className="flex items-center gap-1">Voir<IcoChevDown /></span>}
                  </button>
                </div>

                {/* Barre de préférences détectées */}
                {hasPreferences && topCategories.length > 0 && showSugg && (
                  <PreferenceBar
                    topCategories={topCategories}
                    onCatClick={(catId) => handleCatChange(catId)}
                  />
                )}

                {showSugg && (
                  <>
                    {/* Cas 1 : utilisateur avec préférences → grille de suggestions */}
                    {hasPreferences && suggestions.length > 0 && (
                      <div key={gridKey} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 grid-animated">
                        {suggestions.map(sp => (
                          <MiniCard key={sp.id} product={sp} cart={cart} onAdd={addToCart} onDecrease={decreaseQty} onOpenDetail={openDetail} />
                        ))}
                      </div>
                    )}

                    {/* Cas 2 : utilisateur sans préférences → tuiles par catégorie + quelques produits */}
                    {!hasPreferences && (
                      <div className="space-y-5">
                        {/* Quelques produits en avant en mode aléatoire */}
                        {suggestions.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">En ce moment</p>
                            <div key={gridKey} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 grid-animated">
                              {suggestions.map(sp => (
                                <MiniCard key={sp.id} product={sp} cart={cart} onAdd={addToCart} onDecrease={decreaseQty} onOpenDetail={openDetail} />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Tuiles catégories dynamiques */}
                        {categories.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Parcourir par catégorie</p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 grid-animated">
                              {categories.filter(c => c.nb_produits > 0).map(cat => (
                                <CategoryTile
                                  key={cat.id}
                                  cat={cat}
                                  produits={products}
                                  onSelect={(catId) => setActiveCat(catId)}
                                  onTrack={trackCat}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Message d'encouragement */}
                        {suggestions.length === 0 && categories.length === 0 && (
                          <div className="text-center py-16 space-y-3">
                            <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-300 mx-auto"><IcoBox /></div>
                            <p className="font-semibold text-gray-700">Aucun produit disponible</p>
                            <p className="text-sm text-gray-400">Revenez bientôt !</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Cas 3 : chargement en cours */}
                    {suggLoading && suggestions.length === 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </section>

          {/* Sidebar panier desktop */}
          <aside className="hidden lg:block w-80 flex-shrink-0">
            <div className="bg-white rounded-2xl shadow-sm sticky top-20">
              <CartPanel
                cart={cart} pickupLocs={pickupLocs} paymentMode={paymentMode}
                pickupId={pickupId} total={total} totalItems={totalItems} loading={loading}
                onAdd={addToCart} onDecrease={decreaseQty} onRemove={removeFromCart}
                onPickup={setPickupId} onPayMode={setPaymentMode}
                onOrder={handleCreateOrder} onClose={() => {}} isMobile={false}
              />
            </div>
          </aside>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* TAB COMMANDES                                                       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === "orders" && (
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-4 animate-fadeIn">
          <h2 className="text-xl font-bold text-gray-900">Mes commandes</h2>
          {myOrders.length === 0 && (
            <div className="text-center py-16">
              <p className="text-5xl mb-4 flex justify-center text-gray-200"><IcoOrders /></p>
              <p className="text-gray-500">Aucune commande pour l'instant.</p>
            </div>
          )}
          {myOrders.map(o => {
            const si    = STATUS_LABELS[o.status] || { label: o.status, color: "bg-gray-100 text-gray-500" };
            const mInfo = PAYMENT_MODES.find(m => m.value === o.payment_mode);
            return (
              <div key={o.id} className="bg-white rounded-2xl shadow-sm p-4 space-y-3 animate-fadeInUp">
                <div className="flex justify-between items-start flex-wrap gap-2">
                  <div>
                    <p className="font-bold">Commande #{o.id}</p>
                    <p className="text-sm text-gray-400">{o.date}</p>
                  </div>
                  <span className={"px-3 py-1 rounded-full text-xs font-semibold " + si.color}>{si.label}</span>
                </div>
                {o.pickup_location && (
                  <div className="bg-indigo-50 rounded-xl p-3 flex items-start gap-2">
                    <span className="text-indigo-500 mt-0.5 flex-shrink-0"><IcoPin /></span>
                    <div>
                      <p className="font-semibold text-indigo-800 text-sm">{o.pickup_location.nom}</p>
                      <p className="text-xs text-indigo-600">{o.pickup_location.adresse}</p>
                      {o.pickup_location.horaires && (
                        <p className="text-xs text-indigo-500 mt-0.5 flex items-center gap-1"><IcoClock /><span>{o.pickup_location.horaires}</span></p>
                      )}
                    </div>
                  </div>
                )}
                <div className="bg-gray-50 rounded-xl p-3 space-y-1">
                  {o.items && o.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>{it.product_nom} × {it.quantity}</span>
                      <span className="font-medium">{(it.prix * it.quantity).toFixed(2)} Ar</span>
                    </div>
                  ))}
                  <div className="border-t mt-2 pt-2 flex justify-between font-bold">
                    <span>Total</span>
                    <span className="text-indigo-700">{parseFloat(o.total).toFixed(2)} Ar</span>
                  </div>
                </div>
                <div className="text-sm space-y-0.5">
                  <p>Mode : <strong>{mInfo ? mInfo.label : o.payment_mode}</strong></p>
                  {o.payment_ref && (
                    <p>Réf : <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-xs">{o.payment_ref}</span></p>
                  )}
                </div>
                {o.status === "pending" && (
                  <div className="space-y-3 border-t pt-3">
                    {o.temps_restant != null && (
                      <CountdownTimer secondes={o.temps_restant} onExpire={() => setTimeout(() => loadOrders(), 3000)} />
                    )}
                    <p className="text-sm font-semibold text-gray-700">Soumettez votre référence de paiement :</p>
                    <UssdPayButton modeInfo={mInfo || PAYMENT_MODES[0]} total={o.total} userId={user.id} mobile={mobileDevice} />
                    <SubmitRefInline orderId={o.id} userId={user.id}
                      onSuccess={() => { loadOrders(); setMessage("Référence envoyée !"); }}
                      onError={setError} />
                    <button onClick={() => handleCancel(o.id)} className="text-xs text-red-400 hover:text-red-600 transition">
                      Annuler la commande
                    </button>
                  </div>
                )}
                {o.status === "awaiting_confirmation" && (
                  <p className="text-sm text-blue-600 bg-blue-50 rounded-lg p-3">
                    <span className="flex items-center gap-2"><IcoSpinner />Paiement en cours de vérification.</span>
                  </p>
                )}
                {o.status === "ready_for_pickup" && (
                  <div className="bg-purple-50 rounded-xl p-3">
                    <p className="text-sm font-bold text-purple-700">
                      <span className="flex items-center gap-2"><IcoReady />Votre commande est prête !</span>
                    </p>
                    {o.pickup_location && <p className="text-xs text-purple-600 mt-1">{o.pickup_location.nom} — {o.pickup_location.adresse}</p>}
                  </div>
                )}
                {o.status === "picked_up" && (
                  <div className="bg-teal-50 rounded-xl p-3">
                    <p className="text-sm font-bold text-teal-700">
                      <span className="flex items-center gap-2"><IcoCheck />Commande récupérée</span>
                    </p>
                    {o.date_pickup && <p className="text-xs text-teal-600">Le : {o.date_pickup}</p>}
                  </div>
                )}
                {o.status === "not_picked_up" && (
                  <p className="text-sm text-orange-600 bg-orange-50 rounded-lg p-3">
                    <span className="flex items-center gap-2"><IcoAlert />Non récupérée. Contactez le support.</span>
                  </p>
                )}
                {o.status === "rejected" && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">
                    <span className="flex items-center gap-2"><IcoX />Paiement refusé. Vérifiez votre référence.</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── ANALYTICS ──────────────────────────────────────────────────────── */}
      {tab === "analytics" && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <IcoBrain className="text-indigo-600" />
            <h2 className="text-2xl font-bold text-gray-900">Mes Statistiques IA</h2>
          </div>

          {analyticsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <span className="ml-3 text-gray-600">Chargement des statistiques...</span>
            </div>
          ) : analyticsData ? (
            <div className="space-y-6">
              {/* Prix préféré */}
              {analyticsData.prix_prefere && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-green-800 mb-2 flex items-center gap-2">
                    <span className="text-green-600"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M13.5 16a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0"/><path fill="currentColor" d="m14.347.66l3.18 4.456l2.097-.715L21.538 10h.962v12h-21V10h.51v-.01l.648.006zM9.397 10h10.028l-1.037-3.033l-1.522.487zM7.839 8.417L15.55 5.79l-1.604-2.25zM5.5 12h-2v2a2 2 0 0 0 2-2m10 4a3.5 3.5 0 1 0-7 0a3.5 3.5 0 0 0 7 0m5 4v-2a2 2 0 0 0-2 2zm-2-8a2 2 0 0 0 2 2v-2zm-15 8h2a2 2 0 0 0-2-2z"/></svg></span> Prix préféré détecté
                  </h3>
                  <p className="text-3xl font-bold text-green-700">{analyticsData.prix_prefere.toFixed(2)} Ar</p>
                  <p className="text-sm text-green-600 mt-1">Basé sur vos achats et ajouts au panier</p>
                </div>
              )}

              {/* Catégories préférées */}
              {analyticsData.categories && Object.keys(analyticsData.categories).length > 0 && (
                <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-purple-800 mb-4 flex items-center gap-2">
                    <span className="text-purple-600"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 14 14"><path fill="currentColor" fillRule="evenodd" d="M3.173 0c-.508 0-1 .046-1.462.098A1.84 1.84 0 0 0 .09 1.723A14 14 0 0 0 0 3.174c0 .504.043.992.092 1.452a1.84 1.84 0 0 0 1.62 1.625c.462.051.954.098 1.462.098q.172 0 .34-.007a5 5 0 0 1 1.115-1.72A5 5 0 0 1 6.342 3.51q.006-.166.006-.336a14 14 0 0 0-.093-1.451A1.84 1.84 0 0 0 4.634.098A13 13 0 0 0 3.174 0m0 7.62q-.087.564-.086 1.15c0 1.563.446 3.051 1.54 4.146q.381.38.82.658a1.8 1.8 0 0 1-.812.297c-.462.051-.954.098-1.462.098s-1-.047-1.462-.098a1.84 1.84 0 0 1-1.62-1.625c-.05-.46-.092-.948-.092-1.452s.043-.992.092-1.451a1.84 1.84 0 0 1 1.62-1.625c.462-.051.954-.098 1.462-.098m10.702-2.994a1.8 1.8 0 0 1-.296.815a5 5 0 0 0-.658-.819c-1.095-1.094-2.582-1.54-4.147-1.54q-.588 0-1.155.087c0-.502.043-.988.092-1.446A1.84 1.84 0 0 1 9.331.098C9.793.046 10.285 0 10.793 0s1 .046 1.462.098a1.84 1.84 0 0 1 1.62 1.625c.049.46.092.948.092 1.451s-.043.992-.092 1.452M6.395 6.39c-.499.5-.808 1.274-.808 2.38c0 1.104.31 1.879.808 2.378c.5.5 1.275.808 2.38.808s1.88-.309 2.378-.808c.5-.5.808-1.274.808-2.379s-.308-1.88-.808-2.379c-.499-.5-1.274-.808-2.379-.808s-1.88.309-2.379.808m-.883-.884c.796-.797 1.928-1.174 3.262-1.174s2.467.377 3.263 1.174c.797.797 1.174 1.928 1.174 3.263c0 1.087-.25 2.038-.772 2.785l1.38 1.379a.625.625 0 1 1-.885.884l-1.38-1.38c-.745.52-1.695.77-2.78.77c-1.334 0-2.466-.378-3.262-1.175c-.797-.797-1.175-1.928-1.175-3.263s.378-2.466 1.175-3.263" clipRule="evenodd"/></svg></span> Catégories préférées
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Object.entries(analyticsData.categories)
                      .sort(([,a], [,b]) => b - a)
                      .slice(0, 6)
                      .map(([catId, score]) => {
                        const cat = categories.find(c => c.id == catId);
                        return cat ? (
                          <div key={catId} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-purple-100">
                            <span className="w-4 h-4 rounded-full flex-shrink-0" style={{ background: cat.couleur }}></span>
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">{cat.nom}</p>
                              <p className="text-xs text-gray-500">Score: {score.toFixed(1)}</p>
                            </div>
                          </div>
                        ) : null;
                      })}
                  </div>
                </div>
              )}

              {/* Statistiques d'interaction */}
              {analyticsData.interactions && analyticsData.interactions.length > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-blue-800 mb-4 flex items-center gap-2">
                    <span className="text-blue-600"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24"><g fill="currentColor" fillRule="evenodd" clipRule="evenodd"><path d="M22.775 8A9 9 0 0 1 23 10h-9V1a9 9 0 0 1 8.775 7m-2.067 0A7 7 0 0 0 16 3.292V8z"/><path d="M1 14a9 9 0 0 1 11-8.775V12h6.775A9 9 0 1 1 1 14m15.804 0H10V7.196A6.804 6.804 0 1 0 16.804 14"/></g></svg></span> Vos interactions avec les produits
                  </h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {analyticsData.interactions
                      .sort((a, b) => (b.nb_vues + b.nb_panier + b.nb_achat) - (a.nb_vues + a.nb_panier + a.nb_achat))
                      .slice(0, 10)
                      .map((interaction, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{interaction.product_nom}</p>
                            <p className="text-sm text-gray-500">
                              Vues: {interaction.nb_vues} | Panier: {interaction.nb_panier} | Achats: {interaction.nb_achat}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-blue-600">
                              Taux panier: {(interaction.taux_panier * 100).toFixed(1)}%
                            </p>
                            <p className="text-sm font-semibold text-green-600">
                              Taux achat: {(interaction.taux_achat * 100).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                  {analyticsData.interactions.length > 10 && (
                    <p className="text-sm text-blue-600 mt-3 text-center">
                      ... et {analyticsData.interactions.length - 10} autres produits
                    </p>
                  )}
                </div>
              )}

              {/* Message si pas de données */}
              {(!analyticsData.prix_prefere && (!analyticsData.categories || Object.keys(analyticsData.categories).length === 0) && (!analyticsData.interactions || analyticsData.interactions.length === 0)) && (
                <div className="text-center py-12">
                  <IcoEmpty className="mx-auto text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune donnée disponible</h3>
                  <p className="text-gray-500">Continuez à naviguer et acheter pour voir vos statistiques apparaître !</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <IcoEmpty className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Erreur de chargement</h3>
              <p className="text-gray-500">Impossible de charger vos statistiques. Réessayez plus tard.</p>
            </div>
          )}
        </div>
      )}

      <div className="h-4 lg:hidden"></div>

      {/* Tutoriel */}
      <UserDashboardTutorial 
        isOpen={tutorialOpen} 
        onClose={handleCloseTutorial}
        currentTab={tab}
        onTabChange={setTab}
      />
    </div>
  );
}