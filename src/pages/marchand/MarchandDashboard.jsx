// src/pages/marchand/MarchandDashboard.jsx
import React, { useEffect, useState, useCallback } from "react";

const API = import.meta.env.VITE_API_URL;

export default function MarchandDashboard({ user, onLogout }) {
  // ── TOUS LES HOOKS EN PREMIER ─────────────────────────────────
  const [shop, setShop]             = useState(null);
  const [shopStatus, setShopStatus] = useState("loading");
  const [products, setProducts]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [editedProducts, setEditedProducts] = useState({});

  const [newShop, setNewShop]       = useState({ nom: "", description: "", logo: "" });
  const [newProduct, setNewProduct] = useState({ nom: "", description: "", prix: "", stock: "", image: "", category_id: "" });

  const [error, setError]     = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!error && !message) return;
    const t = setTimeout(() => { setError(""); setMessage(""); }, 4000);
    return () => clearTimeout(t);
  }, [error, message]);

  const fetchCategories = useCallback(async () => {
    const r = await fetch(`${API}/categories`);
    const d = await r.json();
    setCategories(Array.isArray(d) ? d : []);
  }, []);

  const fetchShop = useCallback(async () => {
    try {
      const [rv, rp] = await Promise.all([
        fetch(`${API}/shops`).then(r => r.json()),
        fetch(`${API}/shops/pending`).then(r => r.json()),
      ]);
      const valid   = Array.isArray(rv) ? rv : [];
      const pending = Array.isArray(rp) ? rp : [];
      const myValid   = valid.find(s => s.owner_id === user.id);
      const myPending = pending.find(s => s.owner_id === user.id);
      if (myValid)        { setShop(myValid);   setShopStatus("valid"); }
      else if (myPending) { setShop(myPending); setShopStatus("pending"); }
      else                { setShop(null);      setShopStatus("none"); }
    } catch { setError("Impossible de récupérer la boutique"); setShopStatus("none"); }
  }, [user.id]);

  const fetchProducts = useCallback(async (shopId) => {
    if (!shopId) return;
    try {
      const r = await fetch(`${API}/products?shop_id=${shopId}&owner=1`);
      const d = await r.json();
      setProducts(Array.isArray(d) ? d : []);
      setEditedProducts({});
    } catch { setError("Impossible de récupérer les produits"); }
  }, []);

  useEffect(() => { fetchShop(); fetchCategories(); }, [fetchShop, fetchCategories]);
  useEffect(() => { if (shopStatus === "valid" && shop) fetchProducts(shop.id); }, [shopStatus, shop, fetchProducts]);

  // ── GUARD ─────────────────────────────────────────────────────
  if (user.role !== "marchand") {
    return <div className="text-red-500 text-center mt-10 text-2xl">{"Accès refusé"}</div>;
  }

  // ── ACTIONS ───────────────────────────────────────────────────
  const handleCreateShop = async () => {
    setError(""); setMessage("");
    if (!newShop.nom.trim()) { setError("Le nom est obligatoire"); return; }
    try {
      const r = await fetch(`${API}/shops`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...newShop, user_id: user.id }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setMessage(d.message);
      fetchShop();
    } catch { setError("Erreur serveur"); }
  };

  const handleAddProduct = async () => {
    setError(""); setMessage("");
    if (!newProduct.nom.trim()) { setError("Le nom est obligatoire"); return; }
    if (!newProduct.prix || parseFloat(newProduct.prix) < 0) { setError("Prix invalide"); return; }
    try {
      const r = await fetch(`${API}/products`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newProduct,
          prix:        parseFloat(newProduct.prix),
          stock:       parseInt(newProduct.stock || 0),
          category_id: newProduct.category_id ? parseInt(newProduct.category_id) : null,
          shop_id:     shop.id,
          user_id:     user.id,
        }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setProducts(prev => [...prev, d.product]);
      setNewProduct({ nom: "", description: "", prix: "", stock: "", image: "", category_id: "" });
      setMessage("Produit ajouté !");
    } catch { setError("Erreur serveur"); }
  };

  const handleLocalEdit = (productId, field, value) => {
    setEditedProducts(prev => ({ ...prev, [productId]: { ...(prev[productId] || {}), [field]: value } }));
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, [field]: value } : p));
  };

  const handleSaveProduct = async (productId) => {
    const changes = editedProducts[productId];
    if (!changes || Object.keys(changes).length === 0) return;
    try {
      const payload = { ...changes, user_id: user.id };
      if (payload.category_id !== undefined) payload.category_id = payload.category_id ? parseInt(payload.category_id) : null;
      const r = await fetch(`${API}/products/${productId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setEditedProducts(prev => { const n = { ...prev }; delete n[productId]; return n; });
      setMessage("Produit mis à jour !");
    } catch { setError("Erreur serveur"); }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm("Supprimer ce produit ?")) return;
    try {
      const r = await fetch(`${API}/products/${productId}?user_id=${user.id}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setProducts(prev => prev.filter(p => p.id !== productId));
      setMessage("Produit supprimé");
    } catch { setError("Erreur serveur"); }
  };

  const handleAddBadge = async (productId) => {
    const badge = prompt("Nom du badge à ajouter");
    if (!badge?.trim()) return;
    try {
      const r = await fetch(`${API}/products/badge`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: productId, badge: badge.trim(), user_id: user.id }) });
      const d = await r.json();
      if (!r.ok) { setError(d.error); return; }
      setProducts(prev => prev.map(p => p.id === productId ? { ...p, badges: [...(p.badges || []), badge.trim()] } : p));
      setMessage("Badge ajouté");
    } catch { setError("Erreur serveur"); }
  };

  // ── RENDER ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-indigo-900 via-purple-900 to-black text-white space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">{"Dashboard Marchand"}</h2>
        <div className="flex items-center gap-4">
          <span className="text-lg">{user.nom}</span>
          <button onClick={onLogout} className="px-4 py-2 bg-red-500 rounded-xl hover:bg-red-600 transition">Logout</button>
        </div>
      </div>

      {error   && <div className="bg-red-500/20 text-red-300 p-3 rounded-xl">{error}</div>}
      {message && <div className="bg-green-500/20 text-green-300 p-3 rounded-xl">{message}</div>}

      {/* ── SHOP ────────────────────────────────────────── */}
      {shopStatus === "loading" && <p>{"Chargement…"}</p>}

      {shopStatus === "none" && (
        <section className="bg-white/10 p-5 rounded-2xl max-w-md space-y-3">
          <h3 className="text-xl font-semibold">{"Créer votre boutique"}</h3>
          {[["Nom *","nom","text"],["Description","description","text"],["Logo URL","logo","text"]].map(([ph, f, t]) => (
            <input key={f} type={t} placeholder={ph} value={newShop[f]}
              onChange={e => setNewShop(p => ({ ...p, [f]: e.target.value }))}
              className="w-full p-2 rounded bg-white/20" />
          ))}
          <button onClick={handleCreateShop} className="bg-purple-600 px-4 py-2 rounded hover:bg-purple-700 transition">{"Créer Boutique"}</button>
        </section>
      )}

      {shopStatus === "pending" && (
        <section className="bg-yellow-500/10 border border-yellow-500/30 p-5 rounded-2xl max-w-md">
          <h3 className="text-xl font-semibold text-yellow-300">{"Boutique en attente de validation"}</h3>
          <p className="mt-2 text-gray-300">{"Votre boutique "}<strong>{shop?.nom}</strong>{" est en cours de validation. Vous pourrez ajouter des produits une fois approuvée."}</p>
        </section>
      )}

      {shopStatus === "valid" && shop && (
        <>
          {/* Shop info */}
          <section className="bg-white/10 p-5 rounded-2xl max-w-md space-y-2">
            <h3 className="text-xl font-semibold">{"Votre boutique"}</h3>
            <p className="font-bold text-lg">{shop.nom}</p>
            <p className="text-gray-300">{shop.description}</p>
            {shop.logo && <img src={shop.logo} alt="logo" className="w-20 h-20 object-cover rounded-xl" />}
          </section>

          {/* Add product */}
          <section className="bg-white/10 p-5 rounded-2xl max-w-2xl space-y-3">
            <h3 className="text-xl font-semibold">{"Ajouter un produit"}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input placeholder="Nom *" value={newProduct.nom}
                onChange={e => setNewProduct(p => ({ ...p, nom: e.target.value }))}
                className="p-2 rounded bg-white/20" />
              <input placeholder="Description" value={newProduct.description}
                onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))}
                className="p-2 rounded bg-white/20" />
              <input type="number" placeholder="Prix (Ar) *" value={newProduct.prix}
                onChange={e => setNewProduct(p => ({ ...p, prix: e.target.value }))}
                className="p-2 rounded bg-white/20" />
              <input type="number" placeholder="Stock" value={newProduct.stock}
                onChange={e => setNewProduct(p => ({ ...p, stock: e.target.value }))}
                className="p-2 rounded bg-white/20" />
              <input placeholder="Image URL" value={newProduct.image}
                onChange={e => setNewProduct(p => ({ ...p, image: e.target.value }))}
                className="p-2 rounded bg-white/20" />
              <select value={newProduct.category_id}
                onChange={e => setNewProduct(p => ({ ...p, category_id: e.target.value }))}
                className="p-2 rounded bg-white/20 text-white">
                <option value="">{"— Catégorie (optionnel) —"}</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.nom}</option>
                ))}
              </select>
            </div>
            <button onClick={handleAddProduct} className="bg-green-500 px-5 py-2 rounded hover:bg-green-600 transition w-full">{"Ajouter le produit"}</button>
          </section>

          {/* Products table */}
          {products.length > 0 && (
            <section className="bg-white/10 p-5 rounded-2xl overflow-x-auto">
              <h3 className="text-xl font-semibold mb-3">{"Vos produits (" + products.length + ")"}</h3>
              <table className="w-full table-auto">
                <thead>
                  <tr className="bg-white/20 text-left">
                    {["Nom","Prix (Ar)","Stock","Catégorie","Image","Badges","Actions"].map(h => (
                      <th key={h} className="px-3 py-2 text-sm">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => {
                    const hasChanges = !!(editedProducts[p.id] && Object.keys(editedProducts[p.id]).length > 0);
                    return (
                      <tr key={p.id} className="hover:bg-white/5 transition border-b border-white/10">
                        <td className="px-3 py-2">
                          <input value={p.nom} onChange={e => handleLocalEdit(p.id,"nom",e.target.value)}
                            className="p-1 rounded bg-white/20 w-full text-sm" />
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" value={p.prix} onChange={e => handleLocalEdit(p.id,"prix",e.target.value)}
                            className="p-1 rounded bg-white/20 w-24 text-sm" />
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" value={p.stock} onChange={e => handleLocalEdit(p.id,"stock",e.target.value)}
                            className="p-1 rounded bg-white/20 w-20 text-sm" />
                        </td>
                        <td className="px-3 py-2">
                          <select value={p.category_id || ""}
                            onChange={e => handleLocalEdit(p.id,"category_id",e.target.value)}
                            className="p-1 rounded bg-white/20 text-sm text-white w-full">
                            <option value="">{"—"}</option>
                            {categories.map(c => (
                              <option key={c.id} value={c.id}>{c.nom}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          {p.image
                            ? <img src={p.image} alt={p.nom} className="w-10 h-10 object-cover rounded" />
                            : <span className="text-gray-500 text-sm">{"—"}</span>
                          }
                        </td>
                        <td className="px-3 py-2">
                          {p.badges && p.badges.length > 0
                            ? p.badges.map((b, i) => (
                                <span key={i} className="bg-yellow-500/20 text-yellow-300 px-2 py-0.5 rounded-full mr-1 text-xs">{b}</span>
                              ))
                            : <span className="text-gray-500 text-sm">{"—"}</span>
                          }
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex gap-1 flex-wrap">
                            <button onClick={() => handleSaveProduct(p.id)} disabled={!hasChanges}
                              className={"px-2 py-1 rounded text-xs font-semibold transition " + (hasChanges ? "bg-purple-500 hover:bg-purple-600" : "bg-white/10 text-gray-500 cursor-not-allowed")}>
                              {"Sauv."}
                            </button>
                            <button onClick={() => handleAddBadge(p.id)} className="bg-yellow-500/30 hover:bg-yellow-500/50 px-2 py-1 rounded text-xs transition">{"+Badge"}</button>
                            <button onClick={() => handleDeleteProduct(p.id)} className="bg-red-500/30 hover:bg-red-500/50 px-2 py-1 rounded text-xs transition">{"Suppr."}</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          {products.length === 0 && (
            <p className="text-gray-400">{"Aucun produit pour le moment."}</p>
          )}
        </>
      )}
    </div>
  );
}