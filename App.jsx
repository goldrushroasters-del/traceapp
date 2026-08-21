import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "./supabaseClient";

// ---------- design tokens ----------
const C = {
  paper: "#EDE3CC",
  ink: "#2B2118",
  inkSoft: "#5A4C3A",
  gold: "#A8791F",
  goldDeep: "#7A5714",
  line: "#C6B384",
  green: "#3F5D3A",
  danger: "#8B2E2E",
};

const ROASTS = [
  { id: "MD", name: "100 Mile Dark Roast" },
  { id: "BB", name: "Billy Barker Brew" },
  { id: "PR", name: "The Prospector" },
  { id: "AN", name: "Antidote (108 Heritage Site)" },
  { id: "MX", name: "Mixed" },
];
const LOCATIONS = [
  { id: "HAT", name: "Hatzic / Mission" },
  { id: "LB", name: "Lone Butte" },
];
const SUPPLIERS = ["Royal Coffee", "West Coast Coffee Traders", "Other"];
const FORMATS = ["400g box (30 count)", "2.27kg bag box (4 per box)", "Mixed"];

function pad(n) {
  return String(n).padStart(2, "0");
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}
function makeLotCode(dateStr, roastId, locId, seq) {
  return `${dateStr}-${roastId}-${locId}${seq > 1 ? "-" + seq : ""}`;
}
function fmtDate(yyyymmdd) {
  if (!yyyymmdd || yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

const inputStyle = {
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 14,
  padding: "9px 10px",
  background: "#F7F1E1",
  border: `1px solid ${C.line}`,
  borderRadius: 3,
  color: C.ink,
  outline: "none",
};

function Stamp({ code, size = 78 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: `2px solid ${C.gold}`,
        boxShadow: `0 0 0 3px ${C.paper}, 0 0 0 4px ${C.gold}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        transform: "rotate(-6deg)",
        background: "rgba(168,121,31,0.06)",
      }}
    >
      <span
        style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontWeight: 700,
          fontSize: size < 60 ? 9 : 10.5,
          letterSpacing: 0.3,
          color: C.goldDeep,
          textAlign: "center",
          lineHeight: 1.15,
          padding: 4,
        }}
      >
        {code}
      </span>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, fontFamily: "'IBM Plex Mono', monospace" }}>
      <span style={{ fontSize: 11, letterSpacing: 1, textTransform: "uppercase", color: C.inkSoft }}>{label}</span>
      {children}
    </label>
  );
}

function Button({ children, onClick, variant = "primary", type = "button", disabled }) {
  const styles = {
    primary: { background: C.ink, color: C.paper, border: `1px solid ${C.ink}` },
    ghost: { background: "transparent", color: C.ink, border: `1px solid ${C.line}` },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles[variant],
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 12.5,
        letterSpacing: 0.5,
        textTransform: "uppercase",
        padding: "10px 18px",
        borderRadius: 3,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  );
}

function Tab({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 12.5,
        letterSpacing: 0.8,
        textTransform: "uppercase",
        padding: "10px 4px",
        marginRight: 28,
        background: "transparent",
        border: "none",
        borderBottom: active ? `2px solid ${C.gold}` : "2px solid transparent",
        color: active ? C.ink : C.inkSoft,
        cursor: "pointer",
        fontWeight: active ? 600 : 400,
      }}
    >
      {children}
    </button>
  );
}

// ---------- New Batch form ----------
function NewBatchForm({ existingCodes, onCreate }) {
  const [dateStr, setDateStr] = useState(todayISO());
  const [roastId, setRoastId] = useState(ROASTS[0].id);
  const [locId, setLocId] = useState(LOCATIONS[0].id);
  const [supplier, setSupplier] = useState(SUPPLIERS[0]);
  const [supplierRef, setSupplierRef] = useState("");
  const [qty, setQty] = useState("");
  const [format, setFormat] = useState(FORMATS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const seq = useMemo(() => {
    const base = `${dateStr}-${roastId}-${locId}`;
    let n = 1;
    while (existingCodes.has(n > 1 ? `${base}-${n}` : base)) n++;
    return n;
  }, [dateStr, roastId, locId, existingCodes]);

  const lotCode = makeLotCode(dateStr, roastId, locId, seq);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!qty || submitting) return;
    setSubmitting(true);
    await onCreate({
      lot_code: lotCode,
      date_str: dateStr,
      roast_id: roastId,
      loc_id: locId,
      supplier,
      supplier_ref: supplierRef,
      qty_kg: qty,
      format,
      notes,
    });
    setSubmitting(false);
    setSupplierRef("");
    setQty("");
    setNotes("");
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 620 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: 16,
          background: "#F7F1E1",
          border: `1px dashed ${C.line}`,
          borderRadius: 4,
        }}
      >
        <Stamp code={lotCode} />
        <div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: C.inkSoft, textTransform: "uppercase", letterSpacing: 1 }}>
            Lot code (auto-generated)
          </div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 17, fontWeight: 600, color: C.ink }}>{lotCode}</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Field label="Roast date">
          <input
            style={inputStyle}
            type="date"
            value={`${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`}
            onChange={(e) => setDateStr(e.target.value.replaceAll("-", ""))}
          />
        </Field>
        <Field label="Location">
          <select style={inputStyle} value={locId} onChange={(e) => setLocId(e.target.value)}>
            {LOCATIONS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Roast">
          <select style={inputStyle} value={roastId} onChange={(e) => setRoastId(e.target.value)}>
            {ROASTS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Package format">
          <select style={inputStyle} value={format} onChange={(e) => setFormat(e.target.value)}>
            {FORMATS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Field>
        <Field label="Green coffee supplier">
          <select style={inputStyle} value={supplier} onChange={(e) => setSupplier(e.target.value)}>
            {SUPPLIERS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Supplier lot / shipment ref">
          <input style={inputStyle} value={supplierRef} onChange={(e) => setSupplierRef(e.target.value)} placeholder="e.g. RC-22381" />
        </Field>
        <Field label="Quantity roasted (kg)">
          <input style={inputStyle} type="number" min="0" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} required />
        </Field>
      </div>

      <Field label="Notes">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <div>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Logging…" : "Log batch"}
        </Button>
      </div>
    </form>
  );
}

// ---------- Distribution log entry form ----------
function DistroForm({ batch, onAdd }) {
  const [customer, setCustomer] = useState("");
  const [qty, setQty] = useState("");
  const [dateStr, setDateStr] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!customer || !qty || submitting) return;
    setSubmitting(true);
    await onAdd({ batch_id: batch.id, customer, qty, date_str: dateStr });
    setSubmitting(false);
    setCustomer("");
    setQty("");
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap", marginTop: 10 }}>
      <Field label="Customer / retailer">
        <input style={{ ...inputStyle, width: 190 }} value={customer} onChange={(e) => setCustomer(e.target.value)} />
      </Field>
      <Field label="Qty (kg)">
        <input style={{ ...inputStyle, width: 90 }} type="number" min="0" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} />
      </Field>
      <Field label="Date shipped">
        <input
          style={{ ...inputStyle, width: 150 }}
          type="date"
          value={`${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`}
          onChange={(e) => setDateStr(e.target.value.replaceAll("-", ""))}
        />
      </Field>
      <Button variant="ghost" type="submit" disabled={submitting}>
        + Add shipment
      </Button>
    </form>
  );
}

// ---------- Batch card ----------
function BatchCard({ batch, distros, onAddDistro }) {
  const [open, setOpen] = useState(false);
  const roast = ROASTS.find((r) => r.id === batch.roast_id)?.name || batch.roast_id;
  const loc = LOCATIONS.find((l) => l.id === batch.loc_id)?.name || batch.loc_id;
  const shipped = distros.reduce((s, d) => s + Number(d.qty || 0), 0);
  const remaining = Math.max(0, Number(batch.qty_kg || 0) - shipped);

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 5, background: "#F7F1E1", overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 16, padding: 16, alignItems: "center", cursor: "pointer" }} onClick={() => setOpen((o) => !o)}>
        <Stamp code={batch.lot_code} size={58} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "'IBM Plex Serif', serif", fontSize: 16, fontWeight: 600, color: C.ink }}>{roast}</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.inkSoft, marginTop: 2 }}>
            {fmtDate(batch.date_str)} · {loc} · {batch.format} · {batch.supplier}
          </div>
        </div>
        <div style={{ textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          <div style={{ color: C.inkSoft }}>{batch.qty_kg} kg roasted</div>
          <div style={{ color: remaining > 0 ? C.green : C.inkSoft }}>{remaining.toFixed(1)} kg on hand</div>
        </div>
      </div>
      {open && (
        <div style={{ padding: "0 16px 16px", borderTop: `1px dashed ${C.line}` }}>
          {batch.supplier_ref && (
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.inkSoft, marginTop: 12 }}>
              Supplier ref: {batch.supplier_ref}
            </div>
          )}
          {batch.notes && (
            <div style={{ fontFamily: "'IBM Plex Serif', serif", fontSize: 13, color: C.ink, marginTop: 8, fontStyle: "italic" }}>
              "{batch.notes}"
            </div>
          )}
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, color: C.inkSoft, marginTop: 16 }}>
            Distribution — {distros.length} shipment{distros.length !== 1 ? "s" : ""}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
            {distros.map((d) => (
              <div
                key={d.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12.5,
                  padding: "6px 10px",
                  background: C.paper,
                  border: `1px solid ${C.line}`,
                  borderRadius: 3,
                }}
              >
                <span>{d.customer}</span>
                <span style={{ color: C.inkSoft }}>
                  {d.qty} kg · {fmtDate(d.date_str)}
                </span>
              </div>
            ))}
            {distros.length === 0 && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.inkSoft }}>No shipments logged yet.</div>}
          </div>
          <DistroForm batch={batch} onAdd={onAddDistro} />
        </div>
      )}
    </div>
  );
}

// ---------- Trace panel ----------
function TracePanel({ batches, distributions }) {
  const [query, setQuery] = useState("");
  const match = batches.find((b) => b.lot_code.toLowerCase() === query.trim().toLowerCase());
  const distros = match ? distributions.filter((d) => d.batch_id === match.id) : [];

  return (
    <div style={{ maxWidth: 620, display: "flex", flexDirection: "column", gap: 18 }}>
      <Field label="Enter a lot code to trace">
        <input style={inputStyle} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 20260817-BB-HAT" />
      </Field>

      {query && !match && (
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.danger }}>No batch found with that lot code.</div>
      )}

      {match && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "center", padding: 16, background: "#F7F1E1", border: `1px solid ${C.line}`, borderRadius: 5 }}>
            <Stamp code={match.lot_code} />
            <div>
              <div style={{ fontFamily: "'IBM Plex Serif', serif", fontSize: 17, fontWeight: 600 }}>
                {ROASTS.find((r) => r.id === match.roast_id)?.name}
              </div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.inkSoft, marginTop: 2 }}>
                Roasted {fmtDate(match.date_str)} at {LOCATIONS.find((l) => l.id === match.loc_id)?.name}
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, color: C.inkSoft, marginBottom: 8 }}>
              ← Backward: sourcing
            </div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: 12, background: "#F7F1E1", border: `1px solid ${C.line}`, borderRadius: 4 }}>
              Supplier: {match.supplier}
              {match.supplier_ref ? ` — ref ${match.supplier_ref}` : ""}
            </div>
          </div>

          <div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, color: C.inkSoft, marginBottom: 8 }}>
              → Forward: distribution ({distros.length} shipment{distros.length !== 1 ? "s" : ""})
            </div>
            {distros.length === 0 && (
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.inkSoft }}>No shipments logged for this lot.</div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {distros.map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 12.5,
                    padding: "8px 12px",
                    background: "#F7F1E1",
                    border: `1px solid ${C.line}`,
                    borderRadius: 3,
                  }}
                >
                  <span>{d.customer}</span>
                  <span style={{ color: C.inkSoft }}>
                    {d.qty} kg · {fmtDate(d.date_str)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- main app ----------
export default function App() {
  const [batches, setBatches] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("new");
  const [error, setError] = useState(null);

  async function loadAll() {
    setLoading(true);
    const { data: b, error: be } = await supabase.from("batches").select("*").order("created_at", { ascending: false });
    const { data: d, error: de } = await supabase.from("distributions").select("*").order("created_at", { ascending: false });
    if (be || de) setError((be || de).message);
    setBatches(b || []);
    setDistributions(d || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function addBatch(batch) {
    const { error: err } = await supabase.from("batches").insert(batch);
    if (err) {
      setError(err.message);
      return;
    }
    await loadAll();
  }
  async function addDistro(entry) {
    const { error: err } = await supabase.from("distributions").insert(entry);
    if (err) {
      setError(err.message);
      return;
    }
    await loadAll();
  }

  const existingCodes = new Set(batches.map((b) => b.lot_code));
  const distrosByBatch = (batchId) => distributions.filter((d) => d.batch_id === batchId);

  return (
    <div style={{ background: C.paper, minHeight: "100vh", padding: "28px 24px 60px" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Rye&family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Serif:wght@400;500;600&display=swap');`}</style>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ fontFamily: "'Rye', serif", fontSize: 30, color: C.goldDeep, lineHeight: 1, marginBottom: 6 }}>
          Gold Rush Roasting Co.
        </div>
        <div
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            color: C.inkSoft,
            borderTop: `1px solid ${C.line}`,
            borderBottom: `1px solid ${C.line}`,
            padding: "8px 0",
            marginBottom: 22,
          }}
        >
          Batch &amp; Lot Traceability Ledger
        </div>

        <div style={{ display: "flex", marginBottom: 22 }}>
          <Tab active={tab === "new"} onClick={() => setTab("new")}>
            New Batch
          </Tab>
          <Tab active={tab === "ledger"} onClick={() => setTab("ledger")}>
            Ledger ({batches.length})
          </Tab>
          <Tab active={tab === "trace"} onClick={() => setTab("trace")}>
            Trace a Lot
          </Tab>
        </div>

        {error && (
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.danger, marginBottom: 16 }}>
            {error} — check that your Supabase tables and keys are set up correctly (see README).
          </div>
        )}

        {loading ? (
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: C.inkSoft }}>Loading ledger…</div>
        ) : (
          <>
            {tab === "new" && <NewBatchForm existingCodes={existingCodes} onCreate={addBatch} />}

            {tab === "ledger" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {batches.length === 0 && (
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.inkSoft }}>
                    No batches logged yet — start on the New Batch tab.
                  </div>
                )}
                {batches.map((b) => (
                  <BatchCard key={b.id} batch={b} distros={distrosByBatch(b.id)} onAddDistro={addDistro} />
                ))}
              </div>
            )}

            {tab === "trace" && <TracePanel batches={batches} distributions={distributions} />}
          </>
        )}
      </div>
    </div>
  );
}
