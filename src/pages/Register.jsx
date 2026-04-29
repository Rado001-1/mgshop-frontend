// src/pages/Register.jsx
import React, { useState, useEffect, useRef } from "react";

// ── Validation email ─────────────────────────────────────────────
const DOMAINES_BLOQUES = [
  "mailinator.com","guerrillamail.com","tempmail.com","throwaway.email",
  "fakeinbox.com","yopmail.com","trashmail.com","dispostable.com",
  "sharklasers.com","grr.la","spam4.me","maildrop.cc","tempr.email",
  "discard.email","spamgourmet.com","trashmail.at","trashmail.io",
  "emailondeck.com","tempinbox.com",
];

function validerEmail(email) {
  const regex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
  if (!regex.test(email)) return "Format d'email invalide";
  const domaine = email.split("@")[1]?.toLowerCase();
  if (DOMAINES_BLOQUES.includes(domaine)) return "Adresses email temporaires non autorisées";
  if (email.length > 150) return "Email trop long";
  return null;
}

// ── Composant principal ──────────────────────────────────────────
export default function Register({ onSuccess }) {
  // Étapes : "form" → "otp" → "done"
  const [etape, setEtape] = useState("form");

  // Données formulaire
  const [nom,        setNom]        = useState("");
  const [email,      setEmail]      = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [confirm,    setConfirm]    = useState("");

  // OTP
  const [digits, setDigits]         = useState(["","","","","",""]);
  const [otpErreur, setOtpErreur]   = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [countdown, setCountdown]   = useState(0);
  const inputRefs = useRef([]);

  // Messages globaux
  const [erreur,  setErreur]  = useState("");
  const [loading, setLoading] = useState(false);

  // Validation live email
  const [emailErreur, setEmailErreur] = useState("");
  const handleEmailChange = (val) => {
    setEmail(val);
    setEmailErreur(val.length > 4 ? (validerEmail(val.trim()) || "") : "");
  };

  // ── Compte à rebours OTP ──────────────────────────────────────
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  };

  // ── Étape 1 : envoyer le code OTP ────────────────────────────
  const handleEnvoyerCode = async () => {
    setErreur("");
    if (!nom.trim() || nom.trim().length < 2) { setErreur("Nom trop court"); return; }
    const errEmail = validerEmail(email.trim());
    if (errEmail) { setErreur(errEmail); return; }
    if (motDePasse.length < 6) { setErreur("Mot de passe : 6 caractères minimum"); return; }
    if (motDePasse !== confirm) { setErreur("Les mots de passe ne correspondent pas"); return; }

    setLoading(true);
    try {
      const res = await fetch("import.meta.env.VITE_API_URL/users/send-otp", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          nom:          nom.trim(),
          email:        email.trim().toLowerCase(),
          mot_de_passe: motDePasse,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setErreur(data.error || "Erreur"); return; }

      setEtape("otp");
      setCountdown(data.expires_in || 600);
      setDigits(["","","","","",""]);
      setOtpErreur("");
      setTimeout(() => inputRefs.current[0]?.focus(), 100);

    } catch {
      setErreur("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  };

  // ── Gestion saisie code OTP (6 cases) ────────────────────────
  const handleDigit = (index, value) => {
    if (value.length > 1) {
      const chars = value.replace(/\D/g, "").slice(0, 6).split("");
      const newDigits = ["","","","","",""];
      chars.forEach((c, i) => { if (i < 6) newDigits[i] = c; });
      setDigits(newDigits);
      inputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    if (!/^\d?$/.test(value)) return;
    const newDigits = [...digits];
    newDigits[index] = value;
    setDigits(newDigits);
    setOtpErreur("");
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleDigitKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "Enter") handleVerifierCode();
  };

  // ── Étape 2 : vérifier le code OTP ───────────────────────────
  const handleVerifierCode = async () => {
    const code = digits.join("");
    if (code.length < 6) { setOtpErreur("Entrez les 6 chiffres"); return; }
    setOtpLoading(true);
    setOtpErreur("");
    try {
      const res = await fetch("import.meta.env.VITE_API_URL/users", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        // ✅ CORRECTION : on envoie aussi nom et mot_de_passe pour créer le compte
        body:    JSON.stringify({
          email:        email.trim().toLowerCase(),
          code,
          nom:          nom.trim(),
          mot_de_passe: motDePasse,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpErreur(data.error || "Code incorrect");
        if (data.error?.includes("expiré") || data.error?.includes("essais")) {
          setTimeout(() => setEtape("form"), 2500);
        }
        return;
      }
      setEtape("done");
      setTimeout(() => onSuccess && onSuccess(), 2500);

    } catch {
      setOtpErreur("Erreur serveur");
    } finally {
      setOtpLoading(false);
    }
  };

  // ── Renvoyena le code eh ─────────────────────────────────────────
  const handleRenvoyer = async () => {
    if (countdown > 0) return;
    setOtpErreur("");
    setDigits(["","","","","",""]);
    setLoading(true);
    try {
      const res = await fetch("import.meta.env.VITE_API_URL/users/send-otp", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          nom:          nom.trim(),
          email:        email.trim().toLowerCase(),
          mot_de_passe: motDePasse,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setOtpErreur(data.error || "Erreur"); return; }
      setCountdown(data.expires_in || 600);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch {
      setOtpErreur("Erreur serveur");
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════
  // RENDU — Étape DONE
  // ════════════════════════════════════════════════════════════
  if (etape === "done") {
    return (
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center text-3xl">
          ✅
        </div>
        <p className="text-green-300 font-bold text-lg text-center">Compte créé avec succès !</p>
        <p className="text-gray-400 text-sm text-center">Redirection vers la connexion...</p>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════
  // RENDU — Étape OTP
  // ════════════════════════════════════════════════════════════
  if (etape === "otp") {
    const codeComplet = digits.every(d => d !== "");
    return (
      <div className="flex flex-col gap-5">

        <div className="text-center space-y-1">
          <div className="text-4xl mb-2">GMAIL</div>
          <p className="font-bold text-white text-lg">Vérifiez votre email</p>
          <p className="text-gray-400 text-sm">
            {"Un code à 6 chiffres a été envoyé à "}
            <span className="text-indigo-300 font-semibold">{email}</span>
          </p>
        </div>

        {countdown > 0 ? (
          <div className="text-center">
            <span className="text-xs text-gray-500">Expire dans </span>
            <span className={
              "text-sm font-mono font-bold " +
              (countdown <= 60 ? "text-red-400 animate-pulse" : "text-amber-400")
            }>
              {formatCountdown(countdown)}
            </span>
          </div>
        ) : (
          <p className="text-center text-red-400 text-sm font-semibold animate-pulse">
            Code expiré
          </p>
        )}

        <div className="flex justify-center gap-3">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={el => inputRefs.current[i] = el}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={d}
              onChange={e => handleDigit(i, e.target.value)}
              onKeyDown={e => handleDigitKeyDown(i, e)}
              onFocus={e => e.target.select()}
              className={
                "w-11 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-white/10 text-white transition-all outline-none " +
                (d
                  ? "border-indigo-400 bg-indigo-500/20"
                  : "border-white/20 focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40")
              }
            />
          ))}
        </div>

        {otpErreur && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">
            {otpErreur}
          </div>
        )}

        <button
          onClick={handleVerifierCode}
          disabled={!codeComplet || otpLoading || countdown <= 0}
          className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg shadow-indigo-500/30 disabled:opacity-40">
          {otpLoading ? "Vérification..." : "Confirmer le code"}
        </button>

        <div className="text-center">
          {countdown > 0 ? (
            <p className="text-gray-500 text-xs">
              Pas reçu ? Vous pouvez renvoyer après expiration du délai.
            </p>
          ) : (
            <button
              onClick={handleRenvoyer}
              disabled={loading}
              className="text-indigo-400 hover:text-indigo-300 text-sm underline transition">
              {loading ? "Envoi..." : "Renvoyer un nouveau code"}
            </button>
          )}
        </div>

        <button
          onClick={() => { setEtape("form"); setErreur(""); }}
          className="text-gray-500 hover:text-gray-300 text-xs text-center transition">
          ← Modifier mes informations
        </button>

      </div>
    );
  }

  // ════════════════════════════════════════════════════════════
  // RENDU — Étape FORM
  // ════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col gap-5">

      {/* Nom */}
      <div className="relative">
        <input
          type="text"
          placeholder=" "
          value={nom}
          onChange={e => setNom(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleEnvoyerCode()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40 transition"
        />
        <label className="absolute left-4 top-2 text-gray-400 text-sm
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500
          transition-all pointer-events-none">
          Nom complet
        </label>
      </div>

      {/* Email */}
      <div className="relative">
        <input
          type="email"
          placeholder=" "
          value={email}
          onChange={e => handleEmailChange(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleEnvoyerCode()}
          className={
            "peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border text-white placeholder-transparent focus:outline-none focus:ring-2 transition " +
            (emailErreur
              ? "border-red-400 focus:border-red-400 focus:ring-red-500/40"
              : "border-white/20 focus:border-indigo-400 focus:ring-indigo-500/40")
          }
        />
        <label className="absolute left-4 top-2 text-gray-400 text-sm
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500
          transition-all pointer-events-none">
          Email
        </label>
        {emailErreur && <p className="text-red-400 text-xs mt-1 ml-1">{emailErreur}</p>}
        {!emailErreur && email.length > 4 && <p className="text-green-400 text-xs mt-1 ml-1">✓ Email valide</p>}
      </div>

      {/* Mot de passe */}
      <div className="relative">
        <input
          type="password"
          placeholder=" "
          value={motDePasse}
          onChange={e => setMotDePasse(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleEnvoyerCode()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-pink-400 focus:ring-2 focus:ring-pink-500/40 transition"
        />
        <label className="absolute left-4 top-2 text-gray-400 text-sm
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500
          transition-all pointer-events-none">
          Mot de passe
        </label>
        {motDePasse.length > 0 && (
          <div className="mt-1 ml-1 flex items-center gap-2">
            <div className="flex gap-1">
              {[1,2,3].map(i => (
                <div key={i} className={
                  "h-1 w-8 rounded-full transition-all " +
                  (motDePasse.length >= i * 3
                    ? i === 1 ? "bg-red-400" : i === 2 ? "bg-yellow-400" : "bg-green-400"
                    : "bg-white/20")
                } />
              ))}
            </div>
            <span className="text-xs text-gray-400">
              {motDePasse.length < 3 ? "Trop court" : motDePasse.length < 6 ? "Faible" : motDePasse.length < 9 ? "Moyen" : "Fort"}
            </span>
          </div>
        )}
      </div>

      {/* Confirmer */}
      <div className="relative">
        <input
          type="password"
          placeholder=" "
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleEnvoyerCode()}
          className={
            "peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border text-white placeholder-transparent focus:outline-none focus:ring-2 transition " +
            (confirm.length > 0 && confirm !== motDePasse
              ? "border-red-400 focus:border-red-400 focus:ring-red-500/40"
              : "border-white/20 focus:border-pink-400 focus:ring-pink-500/40")
          }
        />
        <label className="absolute left-4 top-2 text-gray-400 text-sm
          peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500
          transition-all pointer-events-none">
          Confirmer le mot de passe
        </label>
        {confirm.length > 0 && confirm !== motDePasse && (
          <p className="text-red-400 text-xs mt-1 ml-1">Les mots de passe ne correspondent pas</p>
        )}
        {confirm.length > 0 && confirm === motDePasse && (
          <p className="text-green-400 text-xs mt-1 ml-1">✓ Mots de passe identiques</p>
        )}
      </div>

      {/* Bouton envoyer code */}
      <button
        onClick={handleEnvoyerCode}
        disabled={loading}
        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg shadow-indigo-500/30 disabled:opacity-50">
        {loading ? "Envoi du code..." : "Envoyer le code de vérification →"}
      </button>

      {/* Erreur globale */}
      {erreur && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">
          {erreur}
        </div>
      )}

    </div>
  );
}