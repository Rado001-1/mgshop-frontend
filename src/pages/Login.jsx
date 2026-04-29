// src/pages/Login.jsx
import React, { useState } from "react";
import { saveUser } from "./user/UserDashboard";

const API = import.meta.env.VITE_API_URL;

const ROLES = {
  admin:    "mgshop123pro",
  marchand: "marchand123pro",
};

function genSessionId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function Login({ setUser }) {
  const [role,     setRole]     = useState("user");    // "user" | "admin" | "marchand"
  const [password, setPassword] = useState("");
  const [erreur,   setErreur]   = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleEnter = async () => {
    setErreur("");

    // ── Admin ──────────────────────────────────────────────────
    if (role === "admin") {
      if (!password) { setErreur("Mot de passe requis"); return; }
      if (password !== ROLES.admin) { setErreur("Mot de passe admin incorrect"); return; }
      setLoading(true);
      try {
        const res   = await fetch(`${API}/users`);
        const users = await res.json();
        const admin = users.find(u => u.role === "admin");
        if (!admin) { setErreur("Aucun compte admin trouvé en base."); return; }
        saveUser(admin);
        setUser(admin);
      } catch { setErreur("Impossible de contacter le serveur."); }
      finally   { setLoading(false); }
      return;
    }

    // ── Marchand ───────────────────────────────────────────────
    if (role === "marchand") {
      if (!password) { setErreur("Mot de passe requis"); return; }
      if (password !== ROLES.marchand) { setErreur("Mot de passe marchand incorrect"); return; }
      setLoading(true);
      try {
        const res     = await fetch(`${API}/users`);
        const users   = await res.json();
        const marchand = users.find(u => u.role === "marchand");
        if (!marchand) { setErreur("Aucun compte marchand trouvé en base. Créez-en un depuis le panel admin."); return; }
        saveUser(marchand);
        setUser(marchand);
      } catch { setErreur("Impossible de contacter le serveur."); }
      finally   { setLoading(false); }
      return;
    }

    // ── Visiteur anonyme ───────────────────────────────────────
    setLoading(true);
    try {
      const sid       = genSessionId();
      const fakeEmail = `visiteur_${sid}@mgshop.tmp`;
      const fakeMdp   = `tmp_${sid}_2024`;

      const createRes = await fetch(`${API}/users`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ nom: `Visiteur_${sid}`, email: fakeEmail, mot_de_passe: fakeMdp }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) { setErreur(createData.error || "Erreur création compte."); return; }

      // Récupérer le vrai ID
      const res2    = await fetch(`${API}/users`);
      const users2  = await res2.json();
      const newUser = users2.find(u => u.email === fakeEmail)
                   || { id: createData.id, nom: `Visiteur_${sid}`, email: fakeEmail, role: "user" };
      saveUser(newUser);
      setUser(newUser);
    } catch { setErreur("Impossible de contacter le serveur."); }
    finally   { setLoading(false); }
  };

  const showPassword = role === "admin" || role === "marchand";

  return (
    <div className="flex flex-col gap-5">

      {/* Sélecteur de rôle */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { key: "user",     label: "👤 Visiteur",  desc: "Session anonyme" },
          { key: "marchand", label: "🏪 Marchand",  desc: "Gérez votre boutique" },
          { key: "admin",    label: "⚙️ Admin",     desc: "Administration" },
        ].map(({ key, label, desc }) => (
          <button
            key={key}
            onClick={() => { setRole(key); setPassword(""); setErreur(""); }}
            className={
              "flex flex-col items-center gap-1 px-3 py-3 rounded-xl border-2 text-sm font-semibold transition-all " +
              (role === key
                ? key === "admin"
                  ? "border-red-400 bg-red-500/20 text-white"
                  : key === "marchand"
                    ? "border-yellow-400 bg-yellow-500/20 text-white"
                    : "border-purple-400 bg-purple-500/20 text-white"
                : "border-white/20 bg-white/5 text-gray-400 hover:border-white/40 hover:text-gray-200")
            }
          >
            <span>{label}</span>
            <span className="text-xs font-normal opacity-70">{desc}</span>
          </button>
        ))}
      </div>

      {/* Description selon le rôle */}
      {role === "user" && (
        <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-center space-y-1">
          <p className="text-white font-semibold text-sm">Session visiteur anonyme</p>
          <p className="text-gray-400 text-xs">
            Un compte temporaire unique est créé automatiquement.<br />
            Vos données sont propres à cette session.
          </p>
        </div>
      )}

      {/* Champ mot de passe (admin / marchand) */}
      {showPassword && (
        <div className="relative">
          <input
            type="password"
            placeholder=" "
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleEnter()}
            autoFocus
            className={
              "peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border text-white placeholder-transparent focus:outline-none focus:ring-2 transition " +
              (role === "admin"
                ? "border-red-400/50 focus:border-red-400 focus:ring-red-500/40"
                : "border-yellow-400/50 focus:border-yellow-400 focus:ring-yellow-500/40")
            }
          />
          <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
            {role === "admin" ? "Mot de passe admin" : "Mot de passe marchand"}
          </label>
        </div>
      )}

      {/* Erreur */}
      {erreur && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">
          {erreur}
        </div>
      )}

      {/* Bouton */}
      <button
        onClick={handleEnter}
        disabled={loading}
        className={
          "w-full py-3 rounded-xl font-bold transition-all duration-300 shadow-lg disabled:opacity-50 hover:scale-[1.03] active:scale-[0.97] " +
          (role === "admin"
            ? "bg-gradient-to-r from-red-600 to-rose-600 shadow-red-500/30"
            : role === "marchand"
              ? "bg-gradient-to-r from-yellow-500 to-orange-500 shadow-yellow-500/30"
              : "bg-gradient-to-r from-purple-600 to-indigo-600 shadow-purple-500/30")
        }
      >
        {loading
          ? "Connexion..."
          : role === "admin"
            ? "Connexion admin →"
            : role === "marchand"
              ? "Accéder au dashboard →"
              : "Accéder à la boutique →"}
      </button>

    </div>
  );
}