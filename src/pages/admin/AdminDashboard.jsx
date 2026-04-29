// src/pages/admin/AdminDashboard.jsx
import React, { useState, useEffect, useCallback } from "react";

const API = import.meta.env.VITE_API_URL;

const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981',
                 '#3b82f6','#ef4444','#14b8a6','#f97316','#84cc16'];

const STATUS_INFO = {
  pending:               { label: "En attente paiement",  color: "bg-yellow-500/20 text-yellow-300",  icon: "💳" },
  awaiting_confirmation: { label: "Référence soumise",    color: "bg-blue-500/20 text-blue-300",     icon: "⏳" },
  paid:                  { label: "Payé",                  color: "bg-green-500/20 text-green-300",   icon: "✅" },
  ready_for_pickup:      { label: "Prête à récupérer",    color: "bg-purple-500/20 text-purple-300", icon: "📦" },
  picked_up:             { label: "Récupérée ✓",           color: "bg-teal-500/20 text-teal-300",    icon: "🏠" },
  not_picked_up:         { label: "Non récupérée",         color: "bg-orange-500/20 text-orange-300", icon: "⚠️" },
  rejected:              { label: "Refusé",                color: "bg-red-500/20 text-red-300",       icon: "❌" },
  cancelled:             { label: "Annulée",               color: "bg-white/10 text-gray-400",        icon: "🚫" },
};

export default function AdminDashboard({ user, onLogout }) {
  const [users, setUsers]               = useState([]);
  const [shopsPending, setShopsPending] = useState([]);
  const [shopsValid, setShopsValid]     = useState([]);
  const [ordersAll, setOrdersAll]       = useState([]);
  const [categories, setCategories]     = useState([]);
  const [catStats, setCatStats]         = useState([]);
  const [pickupLocs, setPickupLocs]     = useState([]);
  const [pickupStats, setPickupStats]   = useState([]);

  const [activeTab, setActiveTab] = useState("payments");
  const [error, setError]         = useState("");
  const [message, setMessage]     = useState("");

  const [newMarchand, setNewMarchand] = useState({ nom: "", email: "", mot_de_passe: "" });
  const [search, setSearch]           = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS = 5;

  const [newCat, setNewCat]   = useState({ nom: "", description: "", couleur: COLORS[0] });
  const [editCat, setEditCat] = useState(null);

  const [newLoc, setNewLoc]   = useState({ nom: "", adresse: "", horaires: "" });
  const [editLoc, setEditLoc] = useState(null);

  const [payFilter, setPayFilter] = useState("awaiting_confirmation");
  const [pickupModal, setPickupModal] = useState(null);
  const [pickupNote, setPickupNote]   = useState("");

  // ── NLP ──────────────────────────────────────────────────────
  const [nlpText,      setNlpText]      = useState("");
  const [nlpResult,    setNlpResult]    = useState(null);
  const [nlpLoad,      setNlpLoad]      = useState(false);
  const [spamExamples, setSpamExamples] = useState([]);
  const [newSpamText,  setNewSpamText]  = useState("");
  const [newSpamLabel, setNewSpamLabel] = useState("ham");
  const [spamSaving,   setSpamSaving]   = useState(false);
  const [simTexts,     setSimTexts]     = useState(["", ""]);
  const [simResult,    setSimResult]    = useState(null);
  const [simLoad,      setSimLoad]      = useState(false);

  useEffect(() => {
    if (!error && !message) return;
    const t = setTimeout(() => { setError(""); setMessage(""); }, 4000);
    return () => clearTimeout(t);
  }, [error, message]);

  if (user.role !== "admin") {
    return <div className="text-white text-center mt-10 text-2xl">Accès refusé</div>;
  }

  // ── FETCH ─────────────────────────────────────────────────────
  const reloadUsers = async () => {
    const r = await fetch(`${API}/users`);
    const d = await r.json();
    setUsers(Array.isArray(d) ? d : []);
  };

  const fetchShops = useCallback(async () => {
    const [p, v] = await Promise.all([
      fetch(`${API}/shops/pending`).then(r => r.json()),
      fetch(`${API}/shops`).then(r => r.json()),
    ]);
    setShopsPending(Array.isArray(p) ? p : []);
    setShopsValid(Array.isArray(v) ? v : []);
  }, []);

  const fetchOrders = useCallback(async () => {
    const r = await fetch(`${API}/orders/all`);
    const d = await r.json();
    setOrdersAll(Array.isArray(d) ? d : []);
  }, []);

  const fetchCategories = useCallback(async () => {
    const [cats, stats] = await Promise.all([
      fetch(`${API}/categories`).then(r => r.json()),
      fetch(`${API}/categories/stats`).then(r => r.json()),
    ]);
    setCategories(Array.isArray(cats) ? cats : []);
    setCatStats(Array.isArray(stats) ? stats : []);
  }, []);

  const fetchPickupLocs = useCallback(async () => {
    const [locs, stats] = await Promise.all([
      fetch(`${API}/pickup-locations/all`).then(r => r.json()),
      fetch(`${API}/pickup-locations/stats`).then(r => r.json()),
    ]);
    setPickupLocs(Array.isArray(locs) ? locs : []);
    setPickupStats(Array.isArray(stats) ? stats : []);
  }, []);

  const fetchSpamExamples = useCallback(async () => {
    const r = await fetch(`${API}/nlp/spam/examples`);
    const d = await r.json();
    setSpamExamples(Array.isArray(d) ? d : []);
  }, []);

  useEffect(() => {
    reloadUsers(); fetchShops(); fetchOrders(); fetchCategories(); fetchPickupLocs();
  }, [fetchShops, fetchOrders, fetchCategories, fetchPickupLocs]);

  useEffect(() => {
    if (activeTab === "nlp") fetchSpamExamples();
  }, [activeTab, fetchSpamExamples]);

  // ── ACTIONS USERS ─────────────────────────────────────────────
  const createMarchand = async () => {
    setError(""); setMessage("");
    const { nom, email, mot_de_passe } = newMarchand;
    if (!nom.trim() || !email.trim() || !mot_de_passe.trim()) { setError("Tous les champs sont obligatoires"); return; }
    try {
      const r1 = await fetch(`${API}/users`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: nom.trim(), email: email.trim(), mot_de_passe: mot_de_passe.trim() }),
      });
      const d1 = await r1.json();
      if (!r1.ok) { setError(d1.error); return; }
      await fetch(`${API}/users/role`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_id: user.id, user_id: d1.id, role: "marchand" }),
      });
      setMessage("Marchand créé !"); setNewMarchand({ nom: "", email: "", mot_de_passe: "" }); reloadUsers();
    } catch { setError("Erreur serveur"); }
  };

  const changeRole  = async (uid, role) => {
    await fetch(`${API}/users/role`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ admin_id: user.id, user_id: uid, role }) });
    reloadUsers();
  };
  const deleteUser  = async (uid) => {
    if (!window.confirm("Supprimer ?")) return;
    const r = await fetch(`${API}/users/${uid}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); reloadUsers();
  };
  const validateShop = async (sid) => {
    await fetch(`${API}/shops/validate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ admin_id: user.id, shop_id: sid }) });
    fetchShops();
  };

  // ── ACTIONS PAIEMENTS ─────────────────────────────────────────
  const confirmOrder = async (orderId) => {
    const r = await fetch(`${API}/orders/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ admin_id: user.id, order_id: orderId }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); fetchOrders();
  };
  const rejectOrder = async (orderId) => {
    if (!window.confirm("Rejeter ce paiement ?")) return;
    const r = await fetch(`${API}/orders/reject`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ admin_id: user.id, order_id: orderId }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); fetchOrders();
  };

  // ── ACTIONS RÉCUPÉRATION ──────────────────────────────────────
  const openPickupModal = (orderId, pickedUp) => { setPickupModal({ orderId, picked_up: pickedUp }); setPickupNote(""); };
  const submitPickup = async () => {
    if (!pickupModal) return;
    const r = await fetch(`${API}/orders/${pickupModal.orderId}/mark-pickup`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ admin_id: user.id, picked_up: pickupModal.picked_up, note: pickupNote }),
    });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); setPickupModal(null); fetchOrders();
  };

  // ── ACTIONS CATEGORIES ────────────────────────────────────────
  const createCategory = async () => {
    setError(""); setMessage("");
    if (!newCat.nom.trim()) { setError("Nom obligatoire"); return; }
    try {
      const r = await fetch(`${API}/categories`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...newCat, admin_id: user.id }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setMessage("Catégorie créée !"); setNewCat({ nom: "", description: "", couleur: COLORS[0] }); fetchCategories();
    } catch { setError("Erreur serveur"); }
  };
  const saveEditCat = async () => {
    if (!editCat) return;
    const r = await fetch(`${API}/categories/${editCat.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...editCat, admin_id: user.id }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage("Mise à jour !"); setEditCat(null); fetchCategories();
  };
  const deleteCategory = async (catId) => {
    if (!window.confirm("Supprimer ?")) return;
    const r = await fetch(`${API}/categories/${catId}?admin_id=${user.id}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); fetchCategories();
  };

  // ── ACTIONS PICKUP LOCATIONS ──────────────────────────────────
  const createLoc = async () => {
    setError(""); setMessage("");
    if (!newLoc.nom.trim() || !newLoc.adresse.trim()) { setError("Nom et adresse obligatoires"); return; }
    try {
      const r = await fetch(`${API}/pickup-locations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...newLoc, admin_id: user.id }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setMessage("Lieu créé !"); setNewLoc({ nom: "", adresse: "", horaires: "" }); fetchPickupLocs();
    } catch { setError("Erreur serveur"); }
  };
  const saveEditLoc = async () => {
    if (!editLoc) return;
    const r = await fetch(`${API}/pickup-locations/${editLoc.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...editLoc, admin_id: user.id }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage("Lieu mis à jour !"); setEditLoc(null); fetchPickupLocs();
  };
  const toggleLoc = async (loc) => {
    const r = await fetch(`${API}/pickup-locations/${loc.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actif: !loc.actif, admin_id: user.id }) });
    await r.json(); fetchPickupLocs();
  };
  const deleteLoc = async (locId) => {
    if (!window.confirm("Supprimer ce lieu ?")) return;
    const r = await fetch(`${API}/pickup-locations/${locId}?admin_id=${user.id}`, { method: "DELETE" });
    const d = await r.json();
    if (!r.ok) { setError(d.error); return; }
    setMessage(d.message); fetchPickupLocs();
  };

  // ── ACTIONS NLP ───────────────────────────────────────────────
  const handleNlpClassify = async () => {
    if (!nlpText.trim()) return;
    setNlpLoad(true); setNlpResult(null);
    try {
      const r = await fetch(`${API}/nlp/classify`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: nlpText }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Erreur NLP"); return; }
      setNlpResult(d);
    } catch { setError("Erreur serveur"); }
    finally { setNlpLoad(false); }
  };

  const handleAddSpamExample = async () => {
    if (!newSpamText.trim()) return;
    setSpamSaving(true);
    try {
      const r = await fetch(`${API}/nlp/spam/train`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_id: user.id, text: newSpamText.trim(), label: newSpamLabel }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Erreur"); return; }
      setMessage(d.message || "Exemple ajouté !"); setNewSpamText(""); fetchSpamExamples();
    } catch { setError("Erreur serveur"); }
    finally { setSpamSaving(false); }
  };

  const handleSimilarity = async () => {
    const valid = simTexts.filter(t => t.trim());
    if (valid.length < 2) { setError("Entrez au moins 2 textes"); return; }
    setSimLoad(true); setSimResult(null);
    try {
      const r = await fetch(`${API}/nlp/similarity`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts: valid }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Erreur"); return; }
      setSimResult(d);
    } catch { setError("Erreur serveur"); }
    finally { setSimLoad(false); }
  };

  // ── FILTRES ───────────────────────────────────────────────────
  const filtered   = users.filter(u => u.nom.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())).sort((a, b) => a.nom.localeCompare(b.nom));
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS, currentPage * ITEMS);
  const admins     = paginated.filter(u => u.role === "admin");
  const nonAdmins  = paginated.filter(u => u.role !== "admin");
  const payFiltered = payFilter === "all" ? ordersAll : ordersAll.filter(o => o.status === payFilter);
  const nbAwaiting = ordersAll.filter(o => o.status === "awaiting_confirmation").length;
  const nbReady    = ordersAll.filter(o => o.status === "ready_for_pickup").length;

  const TABS = [
    { key: "payments",   label: "Paiements",    badge: nbAwaiting },
    { key: "pickup",     label: "Récupération", badge: nbReady    },
    { key: "users",      label: "Utilisateurs" },
    { key: "shops",      label: "Boutiques" },
    { key: "categories", label: "Catégories" },
    { key: "nlp",        label: "NLP / IA",    icon: "🧠" },
  ];

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-black via-indigo-900 to-purple-900 text-white">
      {/* SIDEBAR */}
      <aside className="w-64 bg-white/10 backdrop-blur-xl border-r border-white/20 p-5 flex flex-col gap-2">
        <h1 className="text-2xl font-bold mb-6">MG<span className="text-purple-400">Admin</span></h1>
        {TABS.map(t => (
          <button key={t.key} onClick={() => { setActiveTab(t.key); setCurrentPage(1); }}
            className={"w-full text-left p-3 rounded-xl font-semibold transition flex items-center justify-between " + (activeTab === t.key ? "bg-purple-600" : "hover:bg-white/10")}>
            <span>{(t.icon ? t.icon + " " : "") + t.label}</span>
            {t.badge > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{t.badge}</span>
            )}
          </button>
        ))}
      </aside>

      {/* MODAL RÉCUPÉRATION */}
      {pickupModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-indigo-950 border border-white/20 rounded-2xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-xl font-bold">{pickupModal.picked_up ? "✅ Marquer comme récupérée" : "⚠️ Marquer comme non récupérée"}</h3>
            <p className="text-sm text-gray-300">{pickupModal.picked_up ? "Le client a bien récupéré sa commande." : "Le client n'est pas venu récupérer sa commande."}</p>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Note (optionnel)</label>
              <textarea value={pickupNote} onChange={e => setPickupNote(e.target.value)}
                placeholder="Ex: Remis en main propre à 14h30, Absent au créneau…" rows={3}
                className="w-full p-3 bg-white/10 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setPickupModal(null)} className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-sm">Annuler</button>
              <button onClick={submitPickup}
                className={"flex-1 py-2 rounded-xl font-semibold text-sm transition " + (pickupModal.picked_up ? "bg-teal-500 hover:bg-teal-600" : "bg-orange-500 hover:bg-orange-600")}>
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN */}
      <main className="flex-1 p-6 space-y-6 overflow-auto">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-bold">{TABS.find(t => t.key === activeTab)?.label}</h2>
          <div className="flex items-center gap-4">
            <span>{user.nom}</span>
            <button onClick={onLogout} className="px-4 py-2 bg-red-500 rounded-xl hover:bg-red-600 transition">Logout</button>
          </div>
        </div>

        {error   && <div className="bg-red-500/20 text-red-300 p-3 rounded-xl">{error}</div>}
        {message && <div className="bg-green-500/20 text-green-300 p-3 rounded-xl">{message}</div>}

        {/* ── PAIEMENTS ─────────────────────────────────── */}
        {activeTab === "payments" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "À vérifier", value: ordersAll.filter(o=>o.status==="awaiting_confirmation").length, color: "text-blue-400"   },
                { label: "En attente", value: ordersAll.filter(o=>o.status==="pending").length,               color: "text-yellow-400" },
                { label: "Payées",     value: ordersAll.filter(o=>["paid","ready_for_pickup","picked_up"].includes(o.status)).length, color: "text-green-400" },
                { label: "Refusées",   value: ordersAll.filter(o=>o.status==="rejected").length,              color: "text-red-400"    },
              ].map(k => (
                <div key={k.label} className="bg-white/10 rounded-2xl p-4 text-center">
                  <p className={"text-4xl font-bold " + k.color}>{k.value}</p>
                  <p className="text-sm text-gray-300 mt-1">{k.label}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "awaiting_confirmation", label: "À vérifier" },
                { key: "pending",               label: "En attente paiement" },
                { key: "paid",                  label: "Payées" },
                { key: "rejected",              label: "Refusées" },
                { key: "all",                   label: "Toutes" },
              ].map(f => (
                <button key={f.key} onClick={() => setPayFilter(f.key)}
                  className={"px-4 py-1.5 rounded-full text-sm font-semibold transition " + (payFilter === f.key ? "bg-purple-600" : "bg-white/10 hover:bg-white/20")}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="space-y-4">
              {payFiltered.length === 0 && <p className="text-gray-400">Aucune commande.</p>}
              {payFiltered.map(o => {
                const si = STATUS_INFO[o.status] || { label: o.status, color: "bg-white/10 text-gray-400", icon: "?" };
                return (
                  <div key={o.id} className="bg-white/10 rounded-2xl p-5 space-y-3">
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div>
                        <p className="font-bold text-lg">{si.icon + " Commande #" + o.id}</p>
                        <p className="text-sm text-gray-400">Client : {o.user_nom} · {o.date}</p>
                        {o.pickup_location && <p className="text-sm text-indigo-300 mt-0.5">📍 {o.pickup_location.nom}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={"px-3 py-1 rounded-full text-xs font-semibold " + si.color}>{si.label}</span>
                        <span className="text-xl font-bold">{parseFloat(o.total).toFixed(2)} Ar</span>
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-3 space-y-1 text-sm">
                      {o.items && o.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-gray-300">{it.product_nom} × {it.quantity}</span>
                          <span>{(it.prix * it.quantity).toFixed(2)} Ar</span>
                        </div>
                      ))}
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-400">Mode : </span><strong>{o.payment_mode}</strong>
                      {o.payment_ref && <span>  ·  Réf : <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-yellow-300">{o.payment_ref}</span></span>}
                    </div>
                    {o.status === "awaiting_confirmation" && (
                      <div className="flex gap-3 pt-1">
                        <button onClick={() => confirmOrder(o.id)} className="flex-1 py-2 bg-green-500 rounded-xl hover:bg-green-600 transition font-semibold text-sm">✓ Confirmer le paiement</button>
                        <button onClick={() => rejectOrder(o.id)} className="flex-1 py-2 bg-red-500/30 border border-red-500/50 rounded-xl hover:bg-red-500/50 transition font-semibold text-sm">✗ Rejeter</button>
                      </div>
                    )}
                    {o.status === "pending" && (
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-yellow-400">Client n'a pas encore soumis sa référence.</p>
                        <button onClick={() => rejectOrder(o.id)} className="px-4 py-1.5 bg-red-500/20 border border-red-500/30 rounded-xl text-xs font-semibold hover:bg-red-500/40 transition">Annuler</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── RÉCUPÉRATION ──────────────────────────────── */}
        {activeTab === "pickup" && (
          <div className="space-y-6">
            {pickupStats.length > 0 && (
              <section className="bg-white/10 p-5 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Statistiques par lieu</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pickupStats.map(s => (
                    <div key={s.id} className={"bg-white/5 rounded-xl p-4 border-l-4 " + (s.actif ? "border-purple-500" : "border-gray-600")}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className={"w-2 h-2 rounded-full " + (s.actif ? "bg-green-400" : "bg-gray-500")}></span>
                        <span className="font-semibold">{s.nom}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center">
                        {[
                          { v: s.total,      l: "total",  c: "text-white"      },
                          { v: s.ready,      l: "prêtes", c: "text-purple-300" },
                          { v: s.picked_up,  l: "récup.", c: "text-teal-300"   },
                          { v: s.not_picked, l: "manqué", c: "text-orange-300" },
                        ].map(k => (
                          <div key={k.l}><p className={"text-xl font-bold " + k.c}>{k.v}</p><p className="text-xs text-gray-400">{k.l}</p></div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">
                📦 Commandes prêtes à récupérer
                {nbReady > 0 && <span className="ml-2 bg-purple-500 text-white text-xs px-2 py-0.5 rounded-full">{nbReady}</span>}
              </h3>
              {ordersAll.filter(o => o.status === "ready_for_pickup").length === 0
                ? <p className="text-gray-400">Aucune commande en attente de récupération.</p>
                : ordersAll.filter(o => o.status === "ready_for_pickup").map(o => (
                  <div key={o.id} className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div>
                        <p className="font-bold">Commande #{o.id} — {o.user_nom}</p>
                        <p className="text-sm text-gray-400">{o.date}</p>
                        {o.pickup_location && <p className="text-sm text-purple-300">📍 {o.pickup_location.nom} — {o.pickup_location.adresse}</p>}
                      </div>
                      <span className="text-lg font-bold text-purple-300">{parseFloat(o.total).toFixed(2)} Ar</span>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2 text-xs space-y-0.5">
                      {o.items && o.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between text-gray-300">
                          <span>{it.product_nom} × {it.quantity}</span>
                          <span>{(it.prix * it.quantity).toFixed(2)} Ar</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-3 pt-1">
                      <button onClick={() => openPickupModal(o.id, true)} className="flex-1 py-2 bg-teal-500 hover:bg-teal-600 rounded-xl font-semibold text-sm transition">✅ Marquer récupérée</button>
                      <button onClick={() => openPickupModal(o.id, false)} className="flex-1 py-2 bg-orange-500/30 border border-orange-500/50 hover:bg-orange-500/50 rounded-xl font-semibold text-sm transition">⚠️ Non récupérée</button>
                    </div>
                  </div>
                ))
              }
            </section>
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">Historique récupérations</h3>
              {ordersAll.filter(o => o.status === "picked_up" || o.status === "not_picked_up").length === 0
                ? <p className="text-gray-400">Aucun historique.</p>
                : ordersAll.filter(o => o.status === "picked_up" || o.status === "not_picked_up").map(o => {
                    const si = STATUS_INFO[o.status];
                    return (
                      <div key={o.id} className="flex justify-between items-start bg-white/5 p-3 rounded-xl flex-wrap gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={"px-2 py-0.5 rounded-full text-xs font-semibold " + si.color}>{si.icon + " " + si.label}</span>
                            <p className="font-semibold text-sm">Commande #{o.id} — {o.user_nom}</p>
                          </div>
                          {o.pickup_location && <p className="text-xs text-gray-400 mt-0.5">📍 {o.pickup_location.nom}</p>}
                          {o.date_pickup && <p className="text-xs text-gray-400">Récupéré le : {o.date_pickup}</p>}
                          {o.note_pickup && <p className="text-xs text-gray-500 italic mt-0.5">Note : {o.note_pickup}</p>}
                        </div>
                        <span className="text-sm font-bold">{parseFloat(o.total).toFixed(2)} Ar</span>
                      </div>
                    );
                  })
              }
            </section>
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">Gérer les lieux de récupération</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input placeholder="Nom *" value={newLoc.nom} onChange={e => setNewLoc(p => ({ ...p, nom: e.target.value }))} className="p-2 bg-white/10 rounded-xl" />
                <input placeholder="Adresse *" value={newLoc.adresse} onChange={e => setNewLoc(p => ({ ...p, adresse: e.target.value }))} className="p-2 bg-white/10 rounded-xl" />
                <input placeholder="Horaires" value={newLoc.horaires} onChange={e => setNewLoc(p => ({ ...p, horaires: e.target.value }))} className="p-2 bg-white/10 rounded-xl" />
              </div>
              <button onClick={createLoc} className="bg-purple-600 px-5 py-2 rounded-xl hover:bg-purple-700 transition">Ajouter le lieu</button>
              <div className="space-y-2 mt-2">
                {pickupLocs.map(loc => (
                  <div key={loc.id}>
                    {editLoc && editLoc.id === loc.id ? (
                      <div className="bg-white/5 p-3 rounded-xl space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <input value={editLoc.nom} onChange={e => setEditLoc(p => ({ ...p, nom: e.target.value }))} className="p-2 bg-white/10 rounded-lg" placeholder="Nom" />
                          <input value={editLoc.adresse} onChange={e => setEditLoc(p => ({ ...p, adresse: e.target.value }))} className="p-2 bg-white/10 rounded-lg" placeholder="Adresse" />
                          <input value={editLoc.horaires || ""} onChange={e => setEditLoc(p => ({ ...p, horaires: e.target.value }))} className="p-2 bg-white/10 rounded-lg" placeholder="Horaires" />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={saveEditLoc} className="bg-green-500 px-4 py-1.5 rounded-lg text-sm hover:bg-green-600 transition">Sauvegarder</button>
                          <button onClick={() => setEditLoc(null)} className="bg-white/10 px-4 py-1.5 rounded-lg text-sm hover:bg-white/20 transition">Annuler</button>
                        </div>
                      </div>
                    ) : (
                      <div className={"flex justify-between items-center p-3 rounded-xl " + (loc.actif ? "bg-white/5" : "bg-white/5 opacity-50")}>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={"w-2 h-2 rounded-full " + (loc.actif ? "bg-green-400" : "bg-gray-500")}></span>
                            <p className="font-semibold">{loc.nom}</p>
                            {!loc.actif && <span className="text-xs text-gray-400 bg-white/10 px-2 rounded-full">inactif</span>}
                          </div>
                          <p className="text-xs text-gray-300 mt-0.5">📍 {loc.adresse}</p>
                          {loc.horaires && <p className="text-xs text-gray-400">🕐 {loc.horaires}</p>}
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => toggleLoc(loc)} className={"px-3 py-1 rounded text-xs font-semibold transition " + (loc.actif ? "bg-yellow-500/20 hover:bg-yellow-500/40 text-yellow-300" : "bg-green-500/20 hover:bg-green-500/40 text-green-300")}>{loc.actif ? "Désactiver" : "Activer"}</button>
                          <button onClick={() => setEditLoc({ id: loc.id, nom: loc.nom, adresse: loc.adresse, horaires: loc.horaires || "" })} className="px-3 py-1 rounded text-xs font-semibold bg-blue-500/20 hover:bg-blue-500/40 transition">Modifier</button>
                          <button onClick={() => deleteLoc(loc.id)} className="px-3 py-1 rounded text-xs font-semibold bg-red-500/20 hover:bg-red-500/40 transition">Supprimer</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ── UTILISATEURS ──────────────────────────────── */}
        {activeTab === "users" && (
          <div className="space-y-6">
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">Créer un Marchand</h3>
              <div className="flex flex-wrap gap-3">
                {[["Nom","nom","text"],["Email","email","email"],["Mot de passe","mot_de_passe","password"]].map(([ph,f,t]) => (
                  <input key={f} type={t} placeholder={ph} value={newMarchand[f]}
                    onChange={e => setNewMarchand(p => ({ ...p, [f]: e.target.value }))}
                    className="p-2 bg-white/10 rounded-xl flex-1 min-w-[150px]" />
                ))}
                <button onClick={createMarchand} className="bg-purple-600 px-5 py-2 rounded-xl hover:bg-purple-700 transition">Créer</button>
              </div>
            </section>
            {admins.length > 0 && (
              <section className="bg-white/10 p-5 rounded-2xl">
                <h3 className="text-lg font-semibold mb-3">Admins</h3>
                <SimpleTable headers={["Nom","Email","Rôle"]}>
                  {admins.map(u => (
                    <tr key={u.id} className="hover:bg-white/5">
                      <td className="py-2 px-3">{u.nom}</td>
                      <td className="py-2 px-3">{u.email}</td>
                      <td className="py-2 px-3"><RoleBadge role={u.role} /></td>
                    </tr>
                  ))}
                </SimpleTable>
              </section>
            )}
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <input placeholder="Recherche…" value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} className="p-2 bg-white/10 rounded-xl w-full" />
              <SimpleTable headers={["Nom","Email","Rôle","Actions"]}>
                {nonAdmins.map(u => (
                  <tr key={u.id} className="hover:bg-white/5">
                    <td className="py-2 px-3">{u.nom}</td>
                    <td className="py-2 px-3">{u.email}</td>
                    <td className="py-2 px-3"><RoleBadge role={u.role} /></td>
                    <td className="py-2 px-3">
                      <div className="flex gap-2 justify-end">
                        <MiniBtn color="blue"   onClick={() => changeRole(u.id,"user")}>User</MiniBtn>
                        <MiniBtn color="yellow" onClick={() => changeRole(u.id,"marchand")}>Marchand</MiniBtn>
                        <MiniBtn color="red"    onClick={() => deleteUser(u.id)}>Suppr.</MiniBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </SimpleTable>
              {totalPages > 1 && (
                <div className="flex gap-2 justify-center">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <button key={p} onClick={() => setCurrentPage(p)}
                      className={"w-8 h-8 rounded-full text-sm font-semibold transition " + (currentPage === p ? "bg-purple-600" : "bg-white/10 hover:bg-white/20")}>{p}</button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ── BOUTIQUES ─────────────────────────────────── */}
        {activeTab === "shops" && (
          <div className="space-y-6">
            <ShopList title="En attente de validation" shops={shopsPending}
              action={s => <button onClick={() => validateShop(s.id)} className="px-4 py-2 bg-green-500 rounded-xl hover:bg-green-600 transition text-sm">Valider</button>} />
            <ShopList title="Boutiques validées" shops={shopsValid} />
          </div>
        )}

        {/* ── CATÉGORIES ────────────────────────────────── */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            {catStats.length > 0 && (
              <section className="bg-white/10 p-5 rounded-2xl">
                <h3 className="text-xl font-semibold mb-4">Statistiques</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catStats.map(s => (
                    <div key={s.id} className="bg-white/5 rounded-xl p-4 border-l-4" style={{ borderColor: s.couleur }}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="w-3 h-3 rounded-full" style={{ background: s.couleur }}></span>
                        <span className="font-semibold">{s.nom}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div><p className="text-2xl font-bold" style={{ color: s.couleur }}>{s.nb_produits}</p><p className="text-xs text-gray-400">produits</p></div>
                        <div><p className="text-2xl font-bold" style={{ color: s.couleur }}>{s.stock_total}</p><p className="text-xs text-gray-400">stock</p></div>
                        <div><p className="text-lg font-bold" style={{ color: s.couleur }}>{s.revenus.toFixed(0)}</p><p className="text-xs text-gray-400">Ar vendus</p></div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">Ajouter une catégorie</h3>
              <div className="flex flex-wrap gap-3 items-end">
                <input placeholder="Nom *" value={newCat.nom} onChange={e => setNewCat(p => ({ ...p, nom: e.target.value }))} className="p-2 bg-white/10 rounded-xl flex-1 min-w-[150px]" />
                <input placeholder="Description" value={newCat.description} onChange={e => setNewCat(p => ({ ...p, description: e.target.value }))} className="p-2 bg-white/10 rounded-xl flex-1 min-w-[150px]" />
                <div className="flex gap-1">{COLORS.map(c => (<button key={c} onClick={() => setNewCat(p => ({ ...p, couleur: c }))} className={"w-6 h-6 rounded-full border-2 transition " + (newCat.couleur === c ? "border-white scale-110" : "border-transparent")} style={{ background: c }} />))}</div>
                <button onClick={createCategory} className="bg-purple-600 px-5 py-2 rounded-xl hover:bg-purple-700 transition">Créer</button>
              </div>
            </section>
            <section className="bg-white/10 p-5 rounded-2xl space-y-3">
              <h3 className="text-xl font-semibold">Catégories existantes</h3>
              {categories.length === 0 && <p className="text-gray-400">Aucune catégorie.</p>}
              {categories.map(c => (
                <div key={c.id}>
                  {editCat && editCat.id === c.id ? (
                    <div className="bg-white/5 p-3 rounded-xl space-y-2">
                      <div className="flex gap-2 flex-wrap">
                        <input value={editCat.nom} onChange={e => setEditCat(p => ({ ...p, nom: e.target.value }))} className="p-2 bg-white/10 rounded-lg flex-1" />
                        <input value={editCat.description || ""} onChange={e => setEditCat(p => ({ ...p, description: e.target.value }))} className="p-2 bg-white/10 rounded-lg flex-1" placeholder="Description" />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {COLORS.map(col => (<button key={col} onClick={() => setEditCat(p => ({ ...p, couleur: col }))} className={"w-6 h-6 rounded-full border-2 " + (editCat.couleur === col ? "border-white" : "border-transparent")} style={{ background: col }} />))}
                        <button onClick={saveEditCat} className="ml-auto bg-green-500 px-4 py-1 rounded-lg text-sm hover:bg-green-600 transition">Sauvegarder</button>
                        <button onClick={() => setEditCat(null)} className="bg-white/10 px-4 py-1 rounded-lg text-sm hover:bg-white/20 transition">Annuler</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                      <div className="flex items-center gap-3">
                        <span className="w-4 h-4 rounded-full" style={{ background: c.couleur }}></span>
                        <div><p className="font-semibold">{c.nom}</p>{c.description && <p className="text-xs text-gray-400">{c.description}</p>}</div>
                        <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">{c.nb_produits} produit{c.nb_produits > 1 ? "s" : ""}</span>
                      </div>
                      <div className="flex gap-2">
                        <MiniBtn color="blue" onClick={() => setEditCat({ id: c.id, nom: c.nom, description: c.description || "", couleur: c.couleur })}>Modifier</MiniBtn>
                        <MiniBtn color="red"  onClick={() => deleteCategory(c.id)}>Supprimer</MiniBtn>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </section>
          </div>
        )}

        {/* ── NLP / IA ──────────────────────────────────── */}
        {activeTab === "nlp" && (
          <div className="space-y-6">
            {/* Analyse complète */}
            <section className="bg-white/10 p-5 rounded-2xl space-y-4">
              <h3 className="text-xl font-semibold">🔍 Analyse NLP complète</h3>
              <textarea value={nlpText} onChange={e => setNlpText(e.target.value)} rows={4}
                placeholder="Entrez un texte à analyser (description produit, message client, etc.)..."
                className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-sm placeholder-gray-500 resize-none focus:outline-none focus:border-indigo-400" />
              <button onClick={handleNlpClassify} disabled={nlpLoad || !nlpText.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 px-6 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50">
                {nlpLoad ? "Analyse en cours..." : "🧠 Analyser"}
              </button>
              {nlpResult && (
                <div className="space-y-4 mt-2">
                  {/* Tags */}
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-sm font-semibold mb-2 text-gray-300">🏷️ Tags TF-IDF extraits</p>
                    <div className="flex flex-wrap gap-2">
                      {nlpResult.tags.map((t, i) => (
                        <span key={i} className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-sm">#{t}</span>
                      ))}
                      {nlpResult.tags.length === 0 && <p className="text-gray-500 text-sm">Aucun tag</p>}
                    </div>
                  </div>
                  {/* Spam */}
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-sm font-semibold mb-2 text-gray-300">🛡️ Détection spam (Naïve Bayes)</p>
                    <div className="flex items-center gap-4">
                      <span className={"px-3 py-1.5 rounded-xl font-bold text-sm " +
                        (nlpResult.spam.is_spam ? "bg-red-500/20 text-red-300" : "bg-green-500/20 text-green-300")}>
                        {nlpResult.spam.is_spam ? "⚠️ SPAM" : "✅ Légitime"}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className={"h-full rounded-full " +
                            (nlpResult.spam.probability > 0.7 ? "bg-red-500" : nlpResult.spam.probability > 0.4 ? "bg-yellow-400" : "bg-green-400")}
                            style={{ width: (nlpResult.spam.probability * 100) + "%" }} />
                        </div>
                        <span className="text-sm font-bold">{Math.round(nlpResult.spam.probability * 100)}%</span>
                      </div>
                    </div>
                  </div>
                  {/* Similaires */}
                  {nlpResult.similaires.length > 0 && (
                    <div className="bg-white/5 rounded-xl p-4">
                      <p className="text-sm font-semibold mb-2 text-gray-300">🔗 Produits similaires (cosinus)</p>
                      <div className="space-y-2">
                        {nlpResult.similaires.map((p, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <p className="text-sm">{p.nom}</p>
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 rounded-full" style={{ width: (p.similarity * 100) + "%" }} />
                              </div>
                              <span className="text-xs text-indigo-300">{Math.round(p.similarity * 100)}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Calcul de similarité */}
            <section className="bg-white/10 p-5 rounded-2xl space-y-4">
              <h3 className="text-xl font-semibold">📐 Similarité cosinus entre textes</h3>
              <div className="space-y-2">
                {simTexts.map((t, i) => (
                  <textarea key={i} value={t} onChange={e => { const n = [...simTexts]; n[i] = e.target.value; setSimTexts(n); }}
                    rows={2} placeholder={`Texte ${i + 1}...`}
                    className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-sm placeholder-gray-500 resize-none focus:outline-none focus:border-indigo-400" />
                ))}
                <div className="flex gap-2">
                  {simTexts.length < 5 && (
                    <button onClick={() => setSimTexts(p => [...p, ""])}
                      className="text-sm text-indigo-400 hover:text-indigo-300 transition">+ Ajouter un texte</button>
                  )}
                  {simTexts.length > 2 && (
                    <button onClick={() => setSimTexts(p => p.slice(0, -1))}
                      className="text-sm text-red-400 hover:text-red-300 transition">- Supprimer</button>
                  )}
                </div>
              </div>
              <button onClick={handleSimilarity} disabled={simLoad}
                className="bg-purple-600 hover:bg-purple-700 px-6 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50">
                {simLoad ? "Calcul..." : "Calculer la similarité"}
              </button>
              {simResult && (
                <div className="bg-white/5 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-gray-300">Paires les plus similaires</p>
                  {simResult.top_pairs.slice(0, 5).map((pair, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">Texte {pair.i + 1} ↔ Texte {pair.j + 1}</p>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: (pair.score * 100) + "%" }} />
                        </div>
                        <span className="text-xs text-purple-300 font-bold">{(pair.score * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Entraînement spam */}
            <section className="bg-white/10 p-5 rounded-2xl space-y-4">
              <h3 className="text-xl font-semibold">🎓 Entraîner le modèle spam</h3>
              <p className="text-sm text-gray-400">Ajoutez des exemples étiquetés pour améliorer le détecteur de spam.</p>
              <div className="flex gap-3 flex-wrap">
                <textarea value={newSpamText} onChange={e => setNewSpamText(e.target.value)} rows={2}
                  placeholder="Texte d'exemple..."
                  className="flex-1 min-w-[200px] p-3 bg-white/10 border border-white/20 rounded-xl text-sm placeholder-gray-500 resize-none focus:outline-none focus:border-indigo-400" />
                <div className="flex flex-col gap-2">
                  <select value={newSpamLabel} onChange={e => setNewSpamLabel(e.target.value)}
                    className="p-2 bg-white/10 border border-white/20 rounded-xl text-sm focus:outline-none">
                    <option value="ham">✅ Ham (légitime)</option>
                    <option value="spam">⚠️ Spam</option>
                  </select>
                  <button onClick={handleAddSpamExample} disabled={spamSaving || !newSpamText.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl font-semibold text-sm transition disabled:opacity-50">
                    {spamSaving ? "Ajout..." : "Ajouter"}
                  </button>
                </div>
              </div>
              {/* Liste exemples */}
              {spamExamples.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  <p className="text-xs text-gray-400">{spamExamples.length} exemples d'entraînement</p>
                  {spamExamples.map(e => (
                    <div key={e.id} className="flex items-center justify-between bg-white/5 p-2 rounded-lg">
                      <span className={"text-xs px-2 py-0.5 rounded-full mr-2 flex-shrink-0 font-semibold " + (e.label === "spam" ? "bg-red-500/20 text-red-300" : "bg-green-500/20 text-green-300")}>{e.label}</span>
                      <span className="text-xs text-gray-400 flex-1 truncate">{e.text}</span>
                      <span className="text-xs text-gray-600 flex-shrink-0 ml-2">{e.created_at}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function SimpleTable({ headers, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b border-white/20 text-gray-300">
          <tr>{headers.map(h => <th key={h} className="py-2 px-3">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function RoleBadge({ role }) {
  const s = { admin: "bg-red-500/20 text-red-300", marchand: "bg-yellow-500/20 text-yellow-300", user: "bg-blue-500/20 text-blue-300" };
  return <span className={"px-3 py-1 rounded-full text-xs font-semibold " + (s[role] || s.user)}>{role}</span>;
}
function MiniBtn({ color, onClick, children }) {
  const c = { blue: "bg-blue-500/20 hover:bg-blue-500/40", yellow: "bg-yellow-500/20 hover:bg-yellow-500/40", red: "bg-red-500/20 hover:bg-red-500/40" };
  return <button onClick={onClick} className={"px-3 py-1 rounded text-xs font-semibold transition " + (c[color] || c.blue)}>{children}</button>;
}
function ShopList({ title, shops, action }) {
  return (
    <section className="bg-white/10 p-5 rounded-2xl space-y-3">
      <h3 className="text-xl font-semibold">{title}</h3>
      {shops.length === 0 ? <p className="text-gray-400">Aucune boutique.</p>
        : shops.map(s => (
          <div key={s.id} className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
            <div><p className="font-semibold">{s.nom}</p><p className="text-sm text-gray-300">{s.description}</p></div>
            {action && action(s)}
          </div>
        ))}
    </section>
  );
}