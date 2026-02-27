import React, { useMemo, useState, useCallback } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUSES = ["Ouvert", "En cours", "En attente", "Résolu"];
const PRIORITIES = ["Basse", "Normale", "Haute", "Critique"];

const STATUS_CONFIG = {
  "Ouvert":     { color: "#3B82F6", bg: "#EFF6FF", label: "Ouvert" },
  "En cours":   { color: "#F59E0B", bg: "#FFFBEB", label: "En cours" },
  "En attente": { color: "#8B5CF6", bg: "#F5F3FF", label: "En attente" },
  "Résolu":     { color: "#10B981", bg: "#ECFDF5", label: "Résolu" },
};

const PRIORITY_CONFIG = {
  "Basse":    { color: "#6B7280", bg: "#F9FAFB" },
  "Normale":  { color: "#3B82F6", bg: "#EFF6FF" },
  "Haute":    { color: "#F59E0B", bg: "#FFFBEB" },
  "Critique": { color: "#EF4444", bg: "#FEF2F2" },
};

// ─── Seed Data ────────────────────────────────────────────────────────────────
const SEED_CLINICS = [
  { id: "c_rouen",    name: "Unilasalle Rouen",          city: "Rouen" },
  { id: "c_bayonne",  name: "Clinique Vét. Bayonne",     city: "Bayonne" },
  { id: "c_biarritz", name: "Clinique du Littoral",      city: "Biarritz" },
  { id: "c_pau",      name: "Veto Santé Pau",            city: "Pau" },
];

const SUPPORT_AGENTS = [
  { id: "u_me",     name: "Thomas", role: "Support" },
  { id: "u_noemie", name: "Noémie", role: "Support" },
  { id: "u_chloe",  name: "Chloé",  role: "Ops" },
];

const SEED_TICKETS = [
  {
    id: "TCK-1028", clinicId: "c_bayonne",
    title: "Plus de créneaux en ligne",
    status: "En cours", priority: "Haute", channel: "Email",
    createdAt: "2026-02-20T10:12:00Z", updatedAt: "2026-02-21T15:40:00Z",
    tags: ["GMVet", "Synchro"],
    messages: [
      { at: "2026-02-20T10:12:00Z", from: "Clinique", text: "Les RDV en ligne ne remontent plus depuis hier.", kind: "client" },
      { at: "2026-02-20T11:05:00Z", from: "SAV", text: "Je regarde côté synchro GMVet et reviens vers vous.", kind: "client" },
      { at: "2026-02-21T15:40:00Z", from: "SAV", text: "C'était lié à des plages bloquantes sur le planning. Pouvez-vous les retirer ?", kind: "client" },
    ],
  },
  {
    id: "TCK-1031", clinicId: "c_rouen",
    title: "Motif mal orthographié",
    status: "Résolu", priority: "Normale", channel: "Visio",
    createdAt: "2026-02-18T09:00:00Z", updatedAt: "2026-02-18T10:20:00Z",
    tags: ["Motifs"],
    messages: [
      { at: "2026-02-18T09:00:00Z", from: "Clinique", text: "Le motif 'Consultation' est mal orthographié.", kind: "client" },
      { at: "2026-02-18T10:20:00Z", from: "SAV", text: "Motif supprimé puis recréé avec la bonne orthographe.", kind: "client" },
    ],
  },
  {
    id: "TCK-1034", clinicId: "c_biarritz",
    title: "Annulation client trop tardive",
    status: "En attente", priority: "Basse", channel: "Téléphone",
    createdAt: "2026-02-22T08:10:00Z", updatedAt: "2026-02-22T08:45:00Z",
    tags: ["Paramétrage"],
    messages: [
      { at: "2026-02-22T08:10:00Z", from: "Clinique", text: "Peut-on rallonger le délai d'annulation en ligne ?", kind: "client" },
      { at: "2026-02-22T08:45:00Z", from: "SAV", text: "Je peux ajuster le délai si vous me confirmez la durée souhaitée.", kind: "client" },
    ],
  },
  {
    id: "TCK-1037", clinicId: "c_pau",
    title: "Agenda GMVet non sélectionné",
    status: "Ouvert", priority: "Normale", channel: "Email",
    createdAt: "2026-02-23T14:02:00Z", updatedAt: "2026-02-23T14:02:00Z",
    tags: ["GMVet", "Setup"],
    messages: [
      { at: "2026-02-23T14:02:00Z", from: "Clinique", text: "Nos utilisateurs ne remontent pas dans l'outil.", kind: "client" },
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatFR(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `il y a ${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `il y a ${hrs}h`;
  return `il y a ${Math.floor(hrs / 24)}j`;
}

function getInitials(name) {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function nextTicketId(existing) {
  const nums = existing
    .map(t => parseInt(t.id.replace(/\D/g, ""), 10))
    .filter(n => !isNaN(n));
  return `TCK-${(nums.length ? Math.max(...nums) : 1000) + 1}`;
}

// ─── Micro Components ─────────────────────────────────────────────────────────
function StatusBadge({ status, small }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG["Ouvert"];
  return (
    <span style={{
      background: cfg.bg, color: cfg.color,
      padding: small ? "2px 8px" : "3px 10px",
      borderRadius: 99, fontSize: small ? 11 : 12,
      fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5,
      border: `1px solid ${cfg.color}22`,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color, display: "inline-block" }} />
      {status}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG["Normale"];
  return (
    <span style={{
      background: cfg.bg, color: cfg.color,
      padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
      border: `1px solid ${cfg.color}33`,
    }}>
      {priority}
    </span>
  );
}

function Avatar({ name, size = 28 }) {
  const colors = ["#0D7377","#7C3AED","#DB2777","#0369A1","#065F46"];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: colors[idx], color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
      fontFamily: "'DM Sans', sans-serif",
    }}>
      {getInitials(name)}
    </div>
  );
}

function TagChip({ tag }) {
  return (
    <span style={{
      background: "#F0FDF4", color: "#15803D",
      padding: "1px 8px", borderRadius: 99, fontSize: 11, fontWeight: 600,
      border: "1px solid #BBF7D0",
    }}>
      {tag}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TicketingSAV() {
  const [view, setView] = useState("dashboard");
  const [selectedClinicId, setSelectedClinicId] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [composeOpen, setComposeOpen] = useState(false);
  const [replyMode, setReplyMode] = useState("client");
  const [replyDraft, setReplyDraft] = useState("");
  const [ticketStore, setTicketStore] = useState(SEED_TICKETS);
  const [assignees, setAssignees] = useState({
    "TCK-1028": "u_me", "TCK-1031": "u_noemie",
    "TCK-1034": "u_me", "TCK-1037": "u_chloe",
  });
  const [compose, setCompose] = useState({
    clinicId: SEED_CLINICS[0].id, title: "", priority: "Normale",
    assigneeId: "u_me", message: "", tags: "",
  });

  const clinicsById = useMemo(() => Object.fromEntries(SEED_CLINICS.map(c => [c.id, c])), []);
  const agentsById  = useMemo(() => Object.fromEntries(SUPPORT_AGENTS.map(a => [a.id, a])), []);

  // ── Filtered tickets ──
  const allTickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ticketStore
      .filter(t => statusFilter === "Tous" || t.status === statusFilter)
      .filter(t => !q || [t.id, t.title, clinicsById[t.clinicId]?.name || "", ...(t.tags||[])]
        .join(" ").toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [ticketStore, query, statusFilter, clinicsById]);

  const myTickets = useMemo(() =>
    allTickets.filter(t => assignees[t.id] === "u_me" && t.status !== "Résolu"),
    [allTickets, assignees]);

  const clinicTickets = useMemo(() =>
    allTickets.filter(t => t.clinicId === selectedClinicId),
    [allTickets, selectedClinicId]);

  const selectedTicket = useMemo(() => {
    if (selectedTicketId) return ticketStore.find(t => t.id === selectedTicketId) || null;
    return null;
  }, [ticketStore, selectedTicketId]);

  const kpis = useMemo(() => ({
    ouvert:    ticketStore.filter(t => t.status === "Ouvert").length,
    enCours:   ticketStore.filter(t => t.status === "En cours").length,
    attente:   ticketStore.filter(t => t.status === "En attente").length,
    resolu:    ticketStore.filter(t => t.status === "Résolu").length,
    total:     ticketStore.length,
    myOpen:    Object.entries(assignees).filter(([id, uid]) => uid === "u_me" && ticketStore.find(t => t.id === id && t.status !== "Résolu")).length,
  }), [ticketStore, assignees]);

  // ── Actions ──
  const createTicket = useCallback(() => {
    if (!compose.clinicId || !compose.title.trim()) return;
    const now = new Date().toISOString();
    const id = nextTicketId(ticketStore);
    const newT = {
      id, clinicId: compose.clinicId, title: compose.title.trim(),
      status: "Ouvert", priority: compose.priority, channel: "Interne",
      createdAt: now, updatedAt: now,
      tags: compose.tags.split(",").map(s => s.trim()).filter(Boolean),
      messages: compose.message.trim()
        ? [{ at: now, from: "SAV", text: compose.message.trim(), kind: "internal" }]
        : [],
    };
    setTicketStore(prev => [newT, ...prev]);
    setAssignees(prev => ({ ...prev, [id]: compose.assigneeId }));
    setSelectedTicketId(id);
    setComposeOpen(false);
    setCompose(p => ({ ...p, title: "", message: "", tags: "" }));
  }, [compose, ticketStore]);

  const addMessage = useCallback((ticketId, text, kind) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setTicketStore(prev => prev.map(t => t.id !== ticketId ? t : {
      ...t, updatedAt: now,
      messages: [...(t.messages || []), { at: now, from: "SAV", text: trimmed, kind }],
    }));
  }, []);

  const setTicketStatus = useCallback((ticketId, status) => {
    const now = new Date().toISOString();
    setTicketStore(prev => prev.map(t => t.id !== ticketId ? t : { ...t, status, updatedAt: now }));
  }, []);

  const setTicketPriority = useCallback((ticketId, priority) => {
    setTicketStore(prev => prev.map(t => t.id !== ticketId ? t : { ...t, priority }));
  }, []);

  const assignTicket = useCallback((ticketId, agentId) => {
    setAssignees(prev => ({ ...prev, [ticketId]: agentId }));
  }, []);

  // ── Handlers ──
  const handleSendReply = () => {
    if (!selectedTicket || !replyDraft.trim()) return;
    addMessage(selectedTicket.id, replyDraft, replyMode);
    setReplyDraft("");
  };

  const handleSelectClinic = (clinicId) => {
    setSelectedClinicId(clinicId);
    setView("clinic");
    setSelectedTicketId(null);
  };

  const handleSelectTicket = (ticketId) => {
    setSelectedTicketId(ticketId);
  };

  // ─── Sub-views ────────────────────────────────────────────────────────────
  const currentList = view === "myTickets" ? myTickets
                    : view === "clinic"    ? clinicTickets
                    : allTickets;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", minHeight: "100vh", background: "#F8F7F4", color: "#1A1A2E" }}>
      {/* Compose Modal */}
      {composeOpen && (
        <ComposeModal
          compose={compose} setCompose={setCompose}
          onCreate={createTicket} onClose={() => setComposeOpen(false)}
          clinics={SEED_CLINICS} agents={SUPPORT_AGENTS} priorities={PRIORITIES}
        />
      )}

      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "24px 20px", display: "grid", gridTemplateColumns: "264px 1fr", gap: 20, alignItems: "start" }}>
        {/* ── Sidebar ── */}
        <Sidebar
          view={view} setView={setView}
          query={query} setQuery={setQuery}
          statusFilter={statusFilter} setStatusFilter={setStatusFilter}
          clinics={SEED_CLINICS} selectedClinicId={selectedClinicId}
          onSelectClinic={handleSelectClinic}
          onNewTicket={() => setComposeOpen(true)}
          myOpenCount={kpis.myOpen}
          ticketStore={ticketStore}
          assignees={assignees}
        />

        {/* ── Main ── */}
        <main>
          {view === "dashboard" && (
            <DashboardView
              kpis={kpis} tickets={allTickets}
              myTickets={myTickets}
              clinicsById={clinicsById} agentsById={agentsById}
              assignees={assignees} agents={SUPPORT_AGENTS}
              selectedTicket={selectedTicket}
              onSelectTicket={handleSelectTicket}
              onSetStatus={setTicketStatus}
              onSetPriority={setTicketPriority}
              onAssign={assignTicket}
              replyDraft={replyDraft} setReplyDraft={setReplyDraft}
              replyMode={replyMode} setReplyMode={setReplyMode}
              onSendReply={handleSendReply}
            />
          )}

          {view !== "dashboard" && (
            <SplitView
              list={currentList}
              viewLabel={view === "myTickets" ? "Mes tickets" : `${clinicsById[selectedClinicId]?.name || "Clinique"}`}
              clinicsById={clinicsById} agentsById={agentsById}
              assignees={assignees} agents={SUPPORT_AGENTS}
              selectedTicket={selectedTicket}
              onSelectTicket={handleSelectTicket}
              onSetStatus={setTicketStatus}
              onSetPriority={setTicketPriority}
              onAssign={assignTicket}
              replyDraft={replyDraft} setReplyDraft={setReplyDraft}
              replyMode={replyMode} setReplyMode={setReplyMode}
              onSendReply={handleSendReply}
              onNewTicket={() => setComposeOpen(true)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ view, setView, query, setQuery, statusFilter, setStatusFilter, clinics, selectedClinicId, onSelectClinic, onNewTicket, myOpenCount, ticketStore, assignees }) {
  return (
    <aside style={{ background: "#fff", borderRadius: 16, border: "1px solid #E5E3DF", padding: "20px 16px", position: "sticky", top: 24 }}>
      {/* Brand */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: "1px solid #F0EFEC" }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "#0D7377", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 18 }}>🐾</span>
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#1A1A2E" }}>MonRendezVousVeto</div>
          <div style={{ fontSize: 11, color: "#9CA3AF" }}>SAV • Ticketing</div>
        </div>
      </div>

      {/* New ticket */}
      <button onClick={onNewTicket} style={{
        width: "100%", padding: "9px 14px", background: "#0D7377", color: "#fff",
        border: "none", borderRadius: 10, fontSize: 13, fontWeight: 600,
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
        marginBottom: 16, fontFamily: "inherit",
      }}>
        <span style={{ fontSize: 16 }}>+</span> Nouveau ticket
      </button>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 12 }}>
        <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: "#9CA3AF" }}>🔍</span>
        <input
          value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Ticket, clinique, tag…"
          style={{ width: "100%", padding: "8px 10px 8px 32px", border: "1px solid #E5E3DF", borderRadius: 8, fontSize: 12.5, fontFamily: "inherit", outline: "none", color: "#1A1A2E", background: "#FAFAF9" }}
        />
      </div>

      {/* Status filter */}
      <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{
        width: "100%", padding: "7px 10px", border: "1px solid #E5E3DF", borderRadius: 8,
        fontSize: 12.5, fontFamily: "inherit", color: "#1A1A2E", background: "#FAFAF9",
        marginBottom: 16, outline: "none",
      }}>
        <option value="Tous">Tous les statuts</option>
        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>

      {/* Nav */}
      <div style={{ marginBottom: 16 }}>
        <NavItem label="Tableau de bord" icon="📊" active={view === "dashboard"} onClick={() => setView("dashboard")} />
        <NavItem label="Mes tickets" icon="🎫" active={view === "myTickets"} onClick={() => setView("myTickets")} badge={myOpenCount || null} />
      </div>

      <div style={{ borderTop: "1px solid #F0EFEC", paddingTop: 16 }}>
        <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "#9CA3AF", marginBottom: 8, paddingLeft: 4 }}>
          Cliniques partenaires
        </div>
        {clinics.map(c => {
          const openN = ticketStore.filter(t => t.clinicId === c.id && t.status !== "Résolu").length;
          return (
            <NavItem
              key={c.id}
              label={c.name}
              sub={c.city}
              active={view === "clinic" && selectedClinicId === c.id}
              onClick={() => onSelectClinic(c.id)}
              badge={openN || null}
              icon="🏥"
            />
          );
        })}
      </div>
    </aside>
  );
}

function NavItem({ label, sub, icon, active, onClick, badge }) {
  return (
    <button onClick={onClick} style={{
      width: "100%", display: "flex", alignItems: "center", gap: 8,
      padding: "8px 10px", borderRadius: 8, border: "none",
      background: active ? "#0D7377" : "transparent",
      color: active ? "#fff" : "#374151",
      fontFamily: "inherit", fontSize: 13, fontWeight: active ? 600 : 400,
      cursor: "pointer", transition: "background .15s", textAlign: "left",
      marginBottom: 2,
    }}
    onMouseEnter={e => { if (!active) e.currentTarget.style.background = "#F3F4F6"; }}
    onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
    >
      <span style={{ fontSize: 14 }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
      {sub && <span style={{ fontSize: 11, opacity: .6, flexShrink: 0 }}>{sub}</span>}
      {badge != null && (
        <span style={{
          background: active ? "rgba(255,255,255,.25)" : "#0D7377",
          color: active ? "#fff" : "#fff",
          fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 99, flexShrink: 0,
        }}>{badge}</span>
      )}
    </button>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardView({ kpis, tickets, myTickets, clinicsById, agentsById, assignees, agents, selectedTicket, onSelectTicket, onSetStatus, onSetPriority, onAssign, replyDraft, setReplyDraft, replyMode, setReplyMode, onSendReply }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        {[
          { label: "Ouverts",    value: kpis.ouvert,  color: "#3B82F6", sub: "À traiter" },
          { label: "En cours",   value: kpis.enCours, color: "#F59E0B", sub: "En investigation" },
          { label: "En attente", value: kpis.attente, color: "#8B5CF6", sub: "Retour attendu" },
          { label: "Résolus",    value: kpis.resolu,  color: "#10B981", sub: "Ce mois" },
        ].map(k => (
          <div key={k.label} style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E3DF", padding: "16px 18px" }}>
            <div style={{ fontSize: 11, color: "#9CA3AF", fontWeight: 600, textTransform: "uppercase", letterSpacing: .5, marginBottom: 6 }}>{k.label}</div>
            <div style={{ fontSize: 30, fontWeight: 700, color: k.color, lineHeight: 1, fontFamily: "'DM Serif Display', serif" }}>{k.value}</div>
            <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 5 }}>{k.sub}</div>
            <div style={{ height: 3, background: "#F3F4F6", borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.round((k.value / Math.max(kpis.total, 1)) * 100)}%`, background: k.color, borderRadius: 2, transition: "width .5s" }} />
            </div>
          </div>
        ))}
      </div>

      {/* Split: my tickets + detail */}
      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 16, alignItems: "start" }}>
        <TicketListPanel
          list={myTickets.slice(0, 8)}
          title="Mes tickets actifs"
          clinicsById={clinicsById}
          agentsById={agentsById}
          assignees={assignees}
          selectedId={selectedTicket?.id}
          onSelect={onSelectTicket}
        />
        <TicketDetailPanel
          ticket={selectedTicket}
          clinicsById={clinicsById}
          agentsById={agentsById}
          agents={agents}
          assignees={assignees}
          onSetStatus={onSetStatus}
          onSetPriority={onSetPriority}
          onAssign={onAssign}
          replyDraft={replyDraft} setReplyDraft={setReplyDraft}
          replyMode={replyMode} setReplyMode={setReplyMode}
          onSendReply={onSendReply}
        />
      </div>
    </div>
  );
}

// ─── Split View (My Tickets / Clinic) ─────────────────────────────────────────
function SplitView({ list, viewLabel, clinicsById, agentsById, assignees, agents, selectedTicket, onSelectTicket, onSetStatus, onSetPriority, onAssign, replyDraft, setReplyDraft, replyMode, setReplyMode, onSendReply, onNewTicket }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 16, alignItems: "start" }}>
      <TicketListPanel
        list={list} title={viewLabel}
        clinicsById={clinicsById} agentsById={agentsById} assignees={assignees}
        selectedId={selectedTicket?.id} onSelect={onSelectTicket}
        onNewTicket={onNewTicket}
      />
      <TicketDetailPanel
        ticket={selectedTicket}
        clinicsById={clinicsById} agentsById={agentsById} agents={agents} assignees={assignees}
        onSetStatus={onSetStatus} onSetPriority={onSetPriority} onAssign={onAssign}
        replyDraft={replyDraft} setReplyDraft={setReplyDraft}
        replyMode={replyMode} setReplyMode={setReplyMode}
        onSendReply={onSendReply}
      />
    </div>
  );
}

// ─── Ticket List Panel ────────────────────────────────────────────────────────
function TicketListPanel({ list, title, clinicsById, agentsById, assignees, selectedId, onSelect, onNewTicket }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E5E3DF" }}>
      <div style={{ padding: "16px 18px 12px", borderBottom: "1px solid #F0EFEC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
          <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 2 }}>{list.length} ticket{list.length !== 1 ? "s" : ""}</div>
        </div>
        {onNewTicket && (
          <button onClick={onNewTicket} style={{ padding: "5px 12px", background: "#0D7377", color: "#fff", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
            + Nouveau
          </button>
        )}
      </div>
      <div style={{ maxHeight: 600, overflowY: "auto", padding: "8px 8px" }}>
        {list.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 16px", color: "#9CA3AF", fontSize: 13 }}>Aucun ticket.</div>
        ) : list.map(t => {
          const clinic = clinicsById[t.clinicId];
          const agentId = assignees[t.id];
          const agent = agentId ? agentsById[agentId] : null;
          const active = t.id === selectedId;
          return (
            <button key={t.id} onClick={() => onSelect(t.id)} style={{
              width: "100%", textAlign: "left", padding: "12px 10px", borderRadius: 10,
              border: active ? "1.5px solid #0D7377" : "1.5px solid transparent",
              background: active ? "#F0FAFA" : "transparent",
              cursor: "pointer", marginBottom: 2, transition: "all .12s",
              fontFamily: "inherit",
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.background = "#FAFAF9"; }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                <span style={{ fontWeight: 600, fontSize: 13, color: "#1A1A2E", lineHeight: 1.3 }}>{t.title}</span>
                <span style={{ fontSize: 10, color: "#9CA3AF", flexShrink: 0, marginTop: 2 }}>{timeAgo(t.updatedAt)}</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 4 }}>
                <span style={{ fontSize: 10, color: "#6B7280", background: "#F3F4F6", padding: "1px 6px", borderRadius: 99, fontWeight: 600 }}>{t.id}</span>
                {clinic && <span style={{ fontSize: 10, color: "#6B7280", background: "#F3F4F6", padding: "1px 6px", borderRadius: 99 }}>{clinic.name}</span>}
                <StatusBadge status={t.status} small />
                <PriorityBadge priority={t.priority} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {agent && <><Avatar name={agent.name} size={18} /><span style={{ fontSize: 11, color: "#6B7280" }}>{agent.name}</span></>}
                {t.tags?.slice(0, 2).map(tag => <TagChip key={tag} tag={tag} />)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Ticket Detail Panel ──────────────────────────────────────────────────────
function TicketDetailPanel({ ticket: t, clinicsById, agentsById, agents, assignees, onSetStatus, onSetPriority, onAssign, replyDraft, setReplyDraft, replyMode, setReplyMode, onSendReply }) {
  if (!t) {
    return (
      <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E5E3DF", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, padding: 40, color: "#9CA3AF", gap: 8 }}>
        <span style={{ fontSize: 40, opacity: .4 }}>🎫</span>
        <div style={{ fontWeight: 600, fontSize: 14 }}>Aucun ticket sélectionné</div>
        <div style={{ fontSize: 13 }}>Cliquez sur un ticket dans la liste.</div>
      </div>
    );
  }

  const clinic = clinicsById[t.clinicId];
  const agentId = assignees[t.id];
  const agent = agentId ? agentsById[agentId] : null;

  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #E5E3DF", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "18px 20px", borderBottom: "1px solid #F0EFEC", background: "linear-gradient(135deg, #F0FAFA, #fff 60%)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
          <div>
            <div style={{ fontSize: 11, color: "#9CA3AF", fontWeight: 600, marginBottom: 4, fontFamily: "monospace" }}>{t.id} • {t.channel}</div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 19, color: "#1A1A2E", lineHeight: 1.3 }}>{t.title}</div>
          </div>
          <button
            onClick={() => onSetStatus(t.id, t.status === "Résolu" ? "En cours" : "Résolu")}
            style={{
              padding: "7px 14px", borderRadius: 8, border: "none", cursor: "pointer",
              background: t.status === "Résolu" ? "#F3F4F6" : "#10B981",
              color: t.status === "Résolu" ? "#6B7280" : "#fff",
              fontSize: 12, fontWeight: 600, fontFamily: "inherit", flexShrink: 0,
            }}
          >
            {t.status === "Résolu" ? "↩ Réouvrir" : "✓ Résoudre"}
          </button>
        </div>

        {/* Meta badges */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
          <StatusBadge status={t.status} />
          <PriorityBadge priority={t.priority} />
          {clinic && <span style={{ fontSize: 11, padding: "2px 8px", background: "#F3F4F6", borderRadius: 99, color: "#374151" }}>🏥 {clinic.name} • {clinic.city}</span>}
          {t.tags?.map(tag => <TagChip key={tag} tag={tag} />)}
        </div>

        {/* Controls row */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: "#9CA3AF" }}>Statut</span>
            <select value={t.status} onChange={e => onSetStatus(t.id, e.target.value)} style={selectStyle}>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: "#9CA3AF" }}>Priorité</span>
            <select value={t.priority} onChange={e => onSetPriority(t.id, e.target.value)} style={selectStyle}>
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: "#9CA3AF" }}>Assigné à</span>
            {agent && <Avatar name={agent.name} size={22} />}
            <select value={agentId || ""} onChange={e => onAssign(t.id, e.target.value)} style={selectStyle}>
              {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <span style={{ marginLeft: "auto", fontSize: 11, color: "#9CA3AF" }}>
            Mis à jour {formatFR(t.updatedAt)}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div style={{ padding: "16px 20px", borderBottom: "1px solid #F0EFEC", maxHeight: 320, overflowY: "auto" }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: .5, color: "#9CA3AF", marginBottom: 12 }}>
          Historique ({(t.messages || []).length} message{(t.messages||[]).length !== 1 ? "s" : ""})
        </div>
        {(t.messages || []).length === 0 ? (
          <div style={{ fontSize: 13, color: "#9CA3AF" }}>Aucun message.</div>
        ) : (t.messages || []).map((m, i) => (
          <MessageBubble key={i} m={m} />
        ))}
      </div>

      {/* Reply box */}
      <div style={{ padding: "16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>Répondre</div>
          <div style={{ display: "flex", gap: 6 }}>
            {[["client", "✉ Client"], ["internal", "🔒 Interne"]].map(([val, lbl]) => (
              <button key={val} onClick={() => setReplyMode(val)} style={{
                padding: "4px 10px", borderRadius: 6, border: "none", fontSize: 11, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit",
                background: replyMode === val ? "#0D7377" : "#F3F4F6",
                color: replyMode === val ? "#fff" : "#6B7280",
              }}>{lbl}</button>
            ))}
          </div>
        </div>
        <textarea
          value={replyDraft} onChange={e => setReplyDraft(e.target.value)}
          placeholder={replyMode === "internal" ? "Note interne (visible par l'équipe uniquement)…" : "Message au client…"}
          onKeyDown={e => { if (e.ctrlKey && e.key === "Enter") onSendReply(); }}
          style={{
            width: "100%", minHeight: 80, padding: "10px 12px",
            border: `1.5px solid ${replyMode === "internal" ? "#8B5CF6" : "#E5E3DF"}`,
            borderRadius: 10, fontSize: 13, fontFamily: "inherit", resize: "vertical", outline: "none",
            background: replyMode === "internal" ? "#FDFBFF" : "#FAFAF9", lineHeight: 1.5,
            transition: "border-color .15s",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
          <span style={{ fontSize: 11, color: "#9CA3AF" }}>
            {replyMode === "internal" ? "🔒 Note interne" : "✉ Envoyé au client"} · Ctrl+Entrée
          </span>
          <button onClick={onSendReply} disabled={!replyDraft.trim()} style={{
            padding: "8px 18px", background: replyDraft.trim() ? "#0D7377" : "#E5E3DF",
            color: replyDraft.trim() ? "#fff" : "#9CA3AF", border: "none", borderRadius: 8,
            fontSize: 13, fontWeight: 600, cursor: replyDraft.trim() ? "pointer" : "default",
            fontFamily: "inherit", transition: "all .15s",
          }}>
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ m }) {
  const isClient = m.from === "Clinique";
  const isInternal = m.kind === "internal";
  return (
    <div style={{
      display: "flex", gap: 10, marginBottom: 12,
      flexDirection: isClient ? "row" : "row-reverse",
    }}>
      <Avatar name={m.from} size={28} />
      <div style={{ maxWidth: "78%", minWidth: 80 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4, flexDirection: isClient ? "row" : "row-reverse" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{m.from}</span>
          {isInternal && <span style={{ fontSize: 10, background: "#F5F3FF", color: "#7C3AED", padding: "1px 6px", borderRadius: 99, fontWeight: 600 }}>Interne</span>}
          <span style={{ fontSize: 10, color: "#9CA3AF" }}>{formatFR(m.at)}</span>
        </div>
        <div style={{
          padding: "9px 12px", borderRadius: isClient ? "4px 12px 12px 12px" : "12px 4px 12px 12px",
          background: isInternal ? "#F5F3FF" : isClient ? "#F3F4F6" : "#0D7377",
          color: isInternal ? "#5B21B6" : isClient ? "#374151" : "#fff",
          fontSize: 13, lineHeight: 1.55,
          border: isInternal ? "1px solid #DDD6FE" : "none",
        }}>
          {m.text}
        </div>
      </div>
    </div>
  );
}

// ─── Compose Modal ────────────────────────────────────────────────────────────
function ComposeModal({ compose, setCompose, onCreate, onClose, clinics, agents, priorities }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(26,26,46,.5)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 580, maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,.2)" }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #F0EFEC", background: "linear-gradient(135deg, #F0FAFA, #fff 60%)" }}>
          <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 20, color: "#1A1A2E" }}>Nouveau ticket</div>
          <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 3 }}>Créez et assignez immédiatement.</div>
        </div>
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <FormField label="Clinique *">
              <select value={compose.clinicId} onChange={e => setCompose(p => ({ ...p, clinicId: e.target.value }))} style={inputStyle}>
                {clinics.map(c => <option key={c.id} value={c.id}>{c.name} ({c.city})</option>)}
              </select>
            </FormField>
            <FormField label="Assigné à">
              <select value={compose.assigneeId} onChange={e => setCompose(p => ({ ...p, assigneeId: e.target.value }))} style={inputStyle}>
                {agents.map(a => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
              </select>
            </FormField>
            <FormField label="Priorité">
              <select value={compose.priority} onChange={e => setCompose(p => ({ ...p, priority: e.target.value }))} style={inputStyle}>
                {priorities.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
            <FormField label="Tags (virgules)">
              <input value={compose.tags} onChange={e => setCompose(p => ({ ...p, tags: e.target.value }))} placeholder="GMVet, Synchro" style={inputStyle} />
            </FormField>
          </div>
          <FormField label="Titre *">
            <input value={compose.title} onChange={e => setCompose(p => ({ ...p, title: e.target.value }))} placeholder="Ex : Plus de créneaux en ligne" style={inputStyle}
              onKeyDown={e => { if (e.key === "Enter") onCreate(); }} />
          </FormField>
          <FormField label="Premier message (optionnel)">
            <textarea value={compose.message} onChange={e => setCompose(p => ({ ...p, message: e.target.value }))} placeholder="Contexte, étapes de reproduction…" style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} />
          </FormField>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button onClick={onClose} style={{ ...btnStyle, background: "#F3F4F6", color: "#374151" }}>Annuler</button>
            <button onClick={onCreate} disabled={!compose.clinicId || !compose.title.trim()} style={{ ...btnStyle, background: compose.title.trim() ? "#0D7377" : "#E5E3DF", color: compose.title.trim() ? "#fff" : "#9CA3AF" }}>
              Créer le ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label style={{ fontSize: 11, fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: .4, display: "block", marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const selectStyle = {
  padding: "5px 9px", border: "1px solid #E5E3DF", borderRadius: 7,
  fontSize: 12, fontFamily: "'DM Sans', sans-serif", color: "#1A1A2E",
  background: "#FAFAF9", outline: "none", cursor: "pointer",
};

const inputStyle = {
  width: "100%", padding: "9px 11px", border: "1px solid #E5E3DF", borderRadius: 8,
  fontSize: 13.5, fontFamily: "'DM Sans', sans-serif", color: "#1A1A2E",
  background: "#FAFAF9", outline: "none",
};

const btnStyle = {
  padding: "9px 18px", border: "none", borderRadius: 8,
  fontSize: 13, fontWeight: 600, cursor: "pointer",
  fontFamily: "'DM Sans', sans-serif", transition: "all .15s",
};
