// src/App.jsx
import React, { useState, useEffect } from "react";

import Login from "./pages/Login";
import AdminDashboard from "./pages/admin/AdminDashboard";
import MarchandDashboard from "./pages/marchand/MarchandDashboard";
import UserDashboard from "./pages/user/UserDashboard";
import { loadSavedUser, clearSavedUser } from "./pages/user/UserDashboard";

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Phase test : persistence désactivée
    // const savedUser = loadSavedUser();
    // if (savedUser) setUser(savedUser);
  }, []);

  const handleLogout = () => {
    clearSavedUser();
    setUser(null);
  };

  if (user) {
    if (user.role === "admin")    return <AdminDashboard    user={user} onLogout={handleLogout} />;
    if (user.role === "marchand") return <MarchandDashboard user={user} onLogout={handleLogout} />;
    return <UserDashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-black relative overflow-hidden">

      {/* Glow décoratif */}
      <div className="absolute w-[500px] h-[500px] bg-purple-600 opacity-20 blur-3xl rounded-full top-[-100px] left-[-100px]"></div>
      <div className="absolute w-[400px] h-[400px] bg-indigo-500 opacity-20 blur-3xl rounded-full bottom-[-100px] right-[-100px]"></div>

      {/* Card */}
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl p-10 w-full max-w-md text-white rounded-2xl">

        <h1 className="text-4xl font-extrabold text-center mb-2 tracking-wide">
          MG<span className="text-purple-400">Shop</span>
        </h1>
        <p className="text-center text-sm text-gray-300 mb-8">Iray isika</p>

        <Login setUser={setUser} />

      </div>
    </div>
  );
}

export default App;