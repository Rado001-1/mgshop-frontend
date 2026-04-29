// src/components/Navbar.jsx

import React from "react";

export default function Navbar({ user, cartCount = 0, total = 0, onLogout }) {
  return (
    <div className="fixed top-0 left-0 w-full z-50 px-6 py-4">

      <div className="max-w-7xl mx-auto flex items-center justify-between
        bg-white/10 backdrop-blur-xl border border-white/20 
        rounded-2xl px-6 py-3 shadow-lg">

        {/* 🔥 LOGO */}
        <h1 className="text-xl font-extrabold tracking-wide text-white">
          MG<span className="text-purple-400">Shop</span>
        </h1>

        {/* 🔹 CENTRE (optionnel navigation future) */}
        <div className="hidden md:flex gap-6 text-gray-300 text-sm">
          <span className="hover:text-white cursor-pointer transition">
            Produits
          </span>
          <span className="hover:text-white cursor-pointer transition">
            Catégories
          </span>
        </div>

        {/* 🔹 DROITE */}
        <div className="flex items-center gap-4">

          {/* USER */}
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm text-gray-300">Connecté</span>
            <span className="font-semibold text-white">
              {user?.nom}
            </span>
          </div>

          {/* PANIER */}
          <div className="bg-white/10 border border-white/20 px-3 py-1 rounded-xl text-sm">
            🛒 {cartCount} | <span className="text-purple-300">{total}€</span>
          </div>

          {/* LOGOUT */}
          <button
            onClick={onLogout}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-pink-500 hover:scale-[1.05] active:scale-[0.95] transition-all text-sm font-semibold shadow-md shadow-red-500/30"
          >
            Logout
          </button>

        </div>
      </div>
    </div>
  );
}