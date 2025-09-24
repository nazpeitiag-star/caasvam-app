import React, { useState, useEffect } from "react";
import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api";
import { db } from "./firebase";
import { collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";

const MAP_CENTER = { lat: 20.25556, lng: -99.00278 }; // Francisco I. Madero, Hidalgo

function exportCSV(rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]).join(",");
  const csv = [
    headers,
    ...rows.map(r => Object.values(r).map(v => `"${(v||"").toString().replace(/"/g,'""')}"`).join(","))
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "comunidades.csv";
  a.click();
}

export default function App() {
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ""
  });

  const [list, setList] = useState([]);
  const [form, setForm] = useState({ comunidad: "", responsable: "", lat: "", lng: "" });

  useEffect(() => {
    const col = collection(db, "comunidades");
    const unsub = onSnapshot(col, (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setList(docs);
    });
    return () => unsub();
  }, []);

  const add = async () => {
    if (!form.comunidad || !form.lat || !form.lng) return alert("Completa nombre, lat y lng.");
    await addDoc(collection(db, "comunidades"), { ...form, estatus: "programada", fecha: new Date().toISOString() });
    setForm({ comunidad: "", responsable: "", lat: "", lng: "" });
  };

  const cambiarEstatus = async (id, est) => {
    const ref = doc(db, "comunidades", id);
    await updateDoc(ref, { estatus: est });
  };

  const borrar = async (id) => {
    if (!window.confirm("¿Eliminar comunidad?")) return;
    await deleteDoc(doc(db, "comunidades", id));
  };

  return (
    <div style={{ padding: 16, fontFamily: "Arial, sans-serif" }}>
      <h1>CAASVAM - Gestión de Comunidades (Francisco I. Madero)</h1>

      <div style={{ margin: "12px 0" }}>
        <input placeholder="Comunidad" value={form.comunidad} onChange={e => setForm({...form, comunidad: e.target.value })} />
        <input placeholder="Responsable" value={form.responsable} onChange={e => setForm({...form, responsable: e.target.value })} />
        <input placeholder="Lat" value={form.lat} onChange={e => setForm({...form, lat: e.target.value })} />
        <input placeholder="Lng" value={form.lng} onChange={e => setForm({...form, lng: e.target.value })} />
        <button onClick={add}>Agregar</button>
        <button onClick={() => exportCSV(list)} style={{ marginLeft: 8 }}>Exportar CSV</button>
      </div>

      <div style={{ height: 400, marginBottom: 12 }}>
        {isLoaded ? (
          <GoogleMap zoom={12} center={MAP_CENTER} mapContainerStyle={{ width: "100%", height: "100%" }}>
            {list.map(c => (
              <Marker key={c.id} position={{ lat: parseFloat(c.lat), lng: parseFloat(c.lng) }}
                label={{ text: c.comunidad, className: "marker-label" }} />
            ))}
          </GoogleMap>
        ) : <div>Cargando mapa... (recuerda configurar VITE_GOOGLE_MAPS_API_KEY en .env)</div>}
      </div>

      <div>
        <h3>Comunidades</h3>
        <table border="1" cellPadding="6">
          <thead><tr><th>Comunidad</th><th>Responsable</th><th>Estatus</th><th>Lat/Lng</th><th>Acciones</th></tr></thead>
          <tbody>
            {list.map(r => (
              <tr key={r.id}>
                <td>{r.comunidad}</td>
                <td>{r.responsable}</td>
                <td>{r.estatus}</td>
                <td>{r.lat}, {r.lng}</td>
                <td>
                  <button onClick={() => cambiarEstatus(r.id, "programada")}>Programada</button>
                  <button onClick={() => cambiarEstatus(r.id, "notificada")}>Notificada</button>
                  <button onClick={() => cambiarEstatus(r.id, "pendiente")}>Pendiente</button>
                  <button onClick={() => cambiarEstatus(r.id, "corte")}>Corte</button>
                  <button onClick={() => borrar(r.id)} style={{ marginLeft: 6 }}>Borrar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
