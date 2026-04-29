// src/pages/Login.jsx
import React, { useState, useEffect, useRef } from "react";
import { saveUser } from "./user/UserDashboard";

const API = import.meta.env.VITE_API_URL;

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
  if (DOMAINES_BLOQUES.includes(domaine)) return "Adresse email temporaire non autorisée";
  return null;
}

// ── Compte à rebours ─────────────────────────────────────────────
function useCountdown(initial) {
  const [val, setVal] = useState(initial);
  useEffect(() => {
    if (val <= 0) return;
    const t = setTimeout(() => setVal(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [val]);
  const reset = (n) => setVal(n);
  const fmt = () => {
    const m = Math.floor(val / 60), s = val % 60;
    return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
  };
  return { val, reset, fmt };
}

// ════════════════════════════════════════════════════════════════
// Composant principal
// ════════════════════════════════════════════════════════════════
export default function Login({ setUser }) {

  // ── Modes : "login" | "forgot_email" | "forgot_otp" | "forgot_mdp" | "done"
  const [mode, setMode] = useState("login");

  // ── Login ────────────────────────────────────────────────────
  const [email,      setEmail]      = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [resterConnecte, setResterConnecte] = useState(true);
  const [loginErr,   setLoginErr]   = useState("");
  const [loginLoad,  setLoginLoad]  = useState(false);

  // ── Forgot — email step ──────────────────────────────────────
  const [resetEmail,    setResetEmail]    = useState("");
  const [resetEmailErr, setResetEmailErr] = useState("");
  const [resetEmailLoad,setResetEmailLoad]= useState(false);

  // ── Forgot — OTP step ────────────────────────────────────────
  const [digits,   setDigits]   = useState(["","","","","",""]);
  const [otpErr,   setOtpErr]   = useState("");
  const [otpLoad,  setOtpLoad]  = useState(false);
  const [otpToken, setOtpToken] = useState("");
  const inputRefs = useRef([]);
  const countdown = useCountdown(0);

  // ── Forgot — nouveau mdp step ────────────────────────────────
  const [newMdp,     setNewMdp]     = useState("");
  const [newMdpConf, setNewMdpConf] = useState("");
  const [newMdpErr,  setNewMdpErr]  = useState("");
  const [newMdpLoad, setNewMdpLoad] = useState(false);

  // ════════════════════════════════════════════════════════════
  // LOGIN
  // ════════════════════════════════════════════════════════════
  const handleLogin = async () => {
    setLoginErr("");
    const errEmail = validerEmail(email.trim());
    if (errEmail) { setLoginErr(errEmail); return; }
    if (!motDePasse.trim()) { setLoginErr("Mot de passe requis"); return; }
    setLoginLoad(true);
    try {
      const res  = await fetch(`${API}/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: email.trim().toLowerCase(), mot_de_passe: motDePasse.trim() }),
      });
      const data = await res.json();
      if (!res.ok) { setLoginErr(data.error || "Email ou mot de passe incorrect"); return; }
      if (!resterConnecte) data._sessionOnly = true;
      saveUser(data);
      setUser(data);
    } catch {
      setLoginErr("Impossible de contacter le serveur");
    } finally {
      setLoginLoad(false);
    }
  };

  // ════════════════════════════════════════════════════════════
  // FORGOT — Étape 1 : envoyer OTP au mail
  // ════════════════════════════════════════════════════════════
  const handleForgotSendOtp = async () => {
    setResetEmailErr("");
    const errEmail = validerEmail(resetEmail.trim());
    if (errEmail) { setResetEmailErr(errEmail); return; }
    setResetEmailLoad(true);
    try {
      const res  = await fetch(`${API}/password/send-otp`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) { setResetEmailErr(data.error || "Erreur"); return; }
      countdown.reset(data.expires_in || 600);
      setDigits(["","","","","",""]);
      setOtpErr("");
      setMode("forgot_otp");
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch {
      setResetEmailErr("Impossible de contacter le serveur");
    } finally {
      setResetEmailLoad(false);
    }
  };

  // ════════════════════════════════════════════════════════════
  // FORGOT — Étape 2 : vérifier OTP
  // ════════════════════════════════════════════════════════════
  const handleDigit = (index, value) => {
    if (value.length > 1) {
      const chars = value.replace(/\D/g,"").slice(0,6).split("");
      const nd = ["","","","","",""];
      chars.forEach((c,i) => { if (i < 6) nd[i] = c; });
      setDigits(nd);
      inputRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    if (!/^\d?$/.test(value)) return;
    const nd = [...digits]; nd[index] = value;
    setDigits(nd); setOtpErr("");
    if (value && index < 5) inputRefs.current[index+1]?.focus();
  };

  const handleDigitKey = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0)
      inputRefs.current[index-1]?.focus();
    if (e.key === "Enter") handleVerifyOtp();
  };

  const handleVerifyOtp = async () => {
    const code = digits.join("");
    if (code.length < 6) { setOtpErr("Entrez les 6 chiffres"); return; }
    setOtpLoad(true); setOtpErr("");
    try {
      const res  = await fetch(`${API}/password/verify-otp`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: resetEmail.trim().toLowerCase(), code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpErr(data.error || "Code incorrect");
        if (data.error?.includes("expiré") || data.error?.includes("essais"))
          setTimeout(() => setMode("forgot_email"), 2500);
        return;
      }
      setOtpToken(data.token);
      setNewMdp(""); setNewMdpConf(""); setNewMdpErr("");
      setMode("forgot_mdp");
    } catch {
      setOtpErr("Erreur serveur");
    } finally {
      setOtpLoad(false);
    }
  };

  // Renvoyer OTP
  const handleRenvoyer = async () => {
    if (countdown.val > 0) return;
    setDigits(["","","","","",""]); setOtpErr("");
    setResetEmailLoad(true);
    try {
      const res  = await fetch(`${API}/password/send-otp`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: resetEmail.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (res.ok) countdown.reset(data.expires_in || 600);
      else setOtpErr(data.error || "Erreur");
    } catch { setOtpErr("Erreur serveur"); }
    finally { setResetEmailLoad(false); setTimeout(() => inputRefs.current[0]?.focus(), 100); }
  };

  // ════════════════════════════════════════════════════════════
  // FORGOT — Étape 3 : nouveau mot de passe
  // ════════════════════════════════════════════════════════════
  const handleResetMdp = async () => {
    setNewMdpErr("");
    if (newMdp.length < 6) { setNewMdpErr("Minimum 6 caractères"); return; }
    if (newMdp !== newMdpConf) { setNewMdpErr("Les mots de passe ne correspondent pas"); return; }
    setNewMdpLoad(true);
    try {
      const res  = await fetch(`${API}/password/reset`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          email:       resetEmail.trim().toLowerCase(),
          token:       otpToken,
          nouveau_mdp: newMdp,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setNewMdpErr(data.error || "Erreur"); return; }
      setMode("done");
      setTimeout(() => {
        setMode("login");
        setEmail(resetEmail);
        setMotDePasse("");
        setResetEmail("");
      }, 2500);
    } catch {
      setNewMdpErr("Erreur serveur");
    } finally {
      setNewMdpLoad(false);
    }
  };

  // ════════════════════════════════════════════════════════════
  // RENDER — DONE
  // ════════════════════════════════════════════════════════════
  if (mode === "done") return (
    <div className="flex flex-col items-center gap-4 py-4">
      <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center text-3xl"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><path fill="#00db09" fill-rule="evenodd" d="M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18m-.232-5.36l5-6l-1.536-1.28l-4.3 5.159l-2.225-2.226l-1.414 1.414l3 3l.774.774z" clip-rule="evenodd"/></svg></div>
      <p className="text-green-300 font-bold text-lg text-center">Mot de passe mis à jour !</p>
      <p className="text-gray-400 text-sm text-center">veullier allez a la page de Connexion</p>
    </div>
  );

  // ════════════════════════════════════════════════════════════
  // RENDER — FORGOT STEP 3 : nouveau mot de passe
  // ════════════════════════════════════════════════════════════
  if (mode === "forgot_mdp") return (
    <div className="flex flex-col gap-5">
      <div className="text-center space-y-1">
        <div className="text-4xl mb-2">🔑</div>
        <p className="font-bold text-white text-lg">Nouveau mot de passe</p>
        <p className="text-gray-400 text-sm">Choisissez un nouveau mot de passe sécurisé</p>
      </div>

      <div className="relative">
        <input type="password" placeholder=" " value={newMdp}
          onChange={e => setNewMdp(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleResetMdp()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/40 transition" />
        <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
          Nouveau mot de passe
        </label>
        {newMdp.length > 0 && (
          <div className="mt-1 ml-1 flex items-center gap-2">
            <div className="flex gap-1">
              {[1,2,3].map(i => (
                <div key={i} className={"h-1 w-8 rounded-full transition-all " +
                  (newMdp.length >= i*3
                    ? i===1?"bg-red-400":i===2?"bg-yellow-400":"bg-green-400"
                    : "bg-white/20")} />
              ))}
            </div>
            <span className="text-xs text-gray-400">
              {newMdp.length < 3?"Trop court":newMdp.length < 6?"Faible":newMdp.length < 9?"Moyen":"Fort"}
            </span>
          </div>
        )}
      </div>

      <div className="relative">
        <input type="password" placeholder=" " value={newMdpConf}
          onChange={e => setNewMdpConf(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleResetMdp()}
          className={
            "peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border text-white placeholder-transparent focus:outline-none focus:ring-2 transition " +
            (newMdpConf.length > 0 && newMdpConf !== newMdp
              ? "border-red-400 focus:border-red-400 focus:ring-red-500/40"
              : "border-white/20 focus:border-indigo-400 focus:ring-indigo-500/40")
          } />
        <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
          Confirmer le mot de passe
        </label>
        {newMdpConf.length > 0 && newMdpConf !== newMdp &&
          <p className="text-red-400 text-xs mt-1 ml-1">Les mots de passe ne correspondent pas</p>}
        {newMdpConf.length > 0 && newMdpConf === newMdp &&
          <p className="text-green-400 text-xs mt-1 ml-1">✓ Mots de passe identiques</p>}
      </div>

      {newMdpErr && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">{newMdpErr}</div>
      )}

      <button onClick={handleResetMdp} disabled={newMdpLoad}
        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg shadow-indigo-500/30 disabled:opacity-50">
        {newMdpLoad ? "Mise à jour..." : "Enregistrer le nouveau mot de passe"}
      </button>
    </div>
  );

  // ════════════════════════════════════════════════════════════
  // RENDER — FORGOT STEP 2 : saisie OTP
  // ════════════════════════════════════════════════════════════
  if (mode === "forgot_otp") {
    const codeComplet = digits.every(d => d !== "");
    return (
      <div className="flex flex-col gap-5">
        <div className="text-center space-y-1">
          <div className="text-4xl mb-2">📧</div>
          <p className="font-bold text-white text-lg">Vérifiez votre email</p>
          <p className="text-gray-400 text-sm">
            Code envoyé à <span className="text-indigo-300 font-semibold">{resetEmail}</span>
          </p>
        </div>

        <div className="text-center">
          {countdown.val > 0 ? (
            <>
              <span className="text-xs text-gray-500">Expire dans </span>
              <span className={"text-sm font-mono font-bold " +
                (countdown.val <= 60 ? "text-red-400 animate-pulse" : "text-amber-400")}>
                {countdown.fmt()}
              </span>
            </>
          ) : (
            <p className="text-red-400 text-sm font-semibold animate-pulse">Code expiré</p>
          )}
        </div>

        <div className="flex justify-center gap-3">
          {digits.map((d, i) => (
            <input key={i} ref={el => inputRefs.current[i] = el}
              type="text" inputMode="numeric" maxLength={6}
              value={d}
              onChange={e => handleDigit(i, e.target.value)}
              onKeyDown={e => handleDigitKey(i, e)}
              onFocus={e => e.target.select()}
              className={"w-11 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-white/10 text-white transition-all outline-none " +
                (d ? "border-indigo-400 bg-indigo-500/20" : "border-white/20 focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40")}
            />
          ))}
        </div>

        {otpErr && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">{otpErr}</div>
        )}

        <button onClick={handleVerifyOtp} disabled={!codeComplet || otpLoad || countdown.val <= 0}
          className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg disabled:opacity-40">
          {otpLoad ? "Vérification..." : "Confirmer le code"}
        </button>

        <div className="text-center">
          {countdown.val > 0 ? (
            <p className="text-gray-500 text-xs">Pas reçu ? Attendez l'expiration pour renvoyer.</p>
          ) : (
            <button onClick={handleRenvoyer} disabled={resetEmailLoad}
              className="text-indigo-400 hover:text-indigo-300 text-sm underline transition">
              {resetEmailLoad ? "Envoi..." : "Renvoyer un nouveau code"}
            </button>
          )}
        </div>

        <button onClick={() => setMode("forgot_email")}
          className="text-gray-500 hover:text-gray-300 text-xs text-center transition">
          ← Modifier l'adresse email
        </button>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════
  // RENDER — FORGOT STEP 1 : saisie email
  // ════════════════════════════════════════════════════════════
  if (mode === "forgot_email") return (
    <div className="flex flex-col gap-5">
      <div className="text-center space-y-1">
        <div className="text-4xl mb-2">AZA ADINOINA FA HEIN</div>
        <p className="font-bold text-white text-lg">Mot de passe oublié ?</p>
        <p className="text-gray-400 text-sm">
          Entrez votre email et nous vous enverrons un code de vérification
        </p>
      </div>

      <div className="relative">
        <input type="email" placeholder=" " value={resetEmail}
          onChange={e => setResetEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleForgotSendOtp()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40 transition" />
        <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
          Votre email
        </label>
      </div>

      {resetEmailErr && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center">{resetEmailErr}</div>
      )}

      <button onClick={handleForgotSendOtp} disabled={resetEmailLoad}
        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg shadow-purple-500/30 disabled:opacity-50">
        {resetEmailLoad ? "Envoi..." : "Envoyer le code de vérification →"}
      </button>

      <button onClick={() => setMode("login")}
        className="text-gray-500 hover:text-gray-300 text-xs text-center transition">
        ← Retour à la connexion
      </button>
    </div>
  );

  // ════════════════════════════════════════════════════════════
  // RENDER — LOGIN normal
  // ════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col gap-5">

      <div className="relative">
        <input type="email" placeholder=" " value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleLogin()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/40 transition" />
        <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
          Email
        </label>
      </div>

      <div className="relative">
        <input type="password" placeholder=" " value={motDePasse}
          onChange={e => setMotDePasse(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleLogin()}
          className="peer w-full px-4 pt-5 pb-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder-transparent focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/40 transition" />
        <label className="absolute left-4 top-2 text-gray-400 text-sm peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-500 transition-all pointer-events-none">
          Mot de passe
        </label>
      </div>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-gray-300">
          <input type="checkbox" checked={resterConnecte}
            onChange={e => setResterConnecte(e.target.checked)}
            className="w-4 h-4 accent-purple-500 rounded" />
          Rester connecté
        </label>
        <button onClick={() => { setMode("forgot_email"); setResetEmail(email); setResetEmailErr(""); }}
          className="text-indigo-400 hover:text-indigo-300 text-sm transition underline">
          Mot de passe oublié ?
        </button>
      </div>

      <button onClick={handleLogin} disabled={loginLoad}
        className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-[1.03] active:scale-[0.97] transition-all duration-300 shadow-lg shadow-purple-500/30 disabled:opacity-50">
        {loginLoad ? "Connexion..." : "Se connecter"}
      </button>

      {loginErr && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-xl text-center animate-pulse">
          {loginErr}
        </div>
      )}

    </div>
  );
}