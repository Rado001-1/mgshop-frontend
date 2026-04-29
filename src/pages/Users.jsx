import React, { useState, useEffect } from "react";

// Filtrer les caractères non-ASCII
function filterASCII(str) {
  return str.replace(/[^\x00-\x7F]/g, "");
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState("");

  // Récupérer les utilisateurs
  const fetchUsers = async () => {
    try {
      const res = await fetch("import.meta.env.VITE_API_URL/users");
      if (!res.ok) throw new Error("Erreur serveur");
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setMessage("Impossible de contacter le serveur.");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Ajouter un utilisateur
  const handleAddUser = async () => {
    setMessage("");
    if (!nom || !email || !motDePasse) {
      setMessage("Tous les champs sont obligatoires !");
      return;
    }

    const body = JSON.stringify({
      nom: filterASCII(nom),
      email: filterASCII(email),
      mot_de_passe: filterASCII(motDePasse),
    });

    try {
      const res = await fetch("import.meta.env.VITE_API_URL/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Erreur serveur");
      }

      const data = await res.json();
      setMessage(data.message);
      setNom("");
      setEmail("");
      setMotDePasse("");
      fetchUsers(); // rafraîchir la liste
    } catch (err) {
      console.error(err);
      setMessage("Impossible de contacter le serveur.");
    }
  };

  return (
    <div style={{ marginTop: "20px" }}>
      <h2>Ajouter un utilisateur</h2>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: "300px" }}>
        <input
          placeholder="Nom"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          style={{ marginBottom: "5px", padding: "5px" }}
        />
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ marginBottom: "5px", padding: "5px" }}
        />
        <input
          type="password"
          placeholder="Mot de passe"
          value={motDePasse}
          onChange={(e) => setMotDePasse(e.target.value)}
          style={{ marginBottom: "10px", padding: "5px" }}
        />
        <button onClick={handleAddUser} style={{ padding: "5px" }}>
          Ajouter
        </button>
      </div>
      {message && <p style={{ color: "red" }}>{message}</p>}

      <h2 style={{ marginTop: "30px" }}>Liste des utilisateurs</h2>
      <ul>
        {users.map((u) => (
          <li key={u.id}>
            {u.nom} - {u.email}
          </li>
        ))}
      </ul>
    </div>
  );
}