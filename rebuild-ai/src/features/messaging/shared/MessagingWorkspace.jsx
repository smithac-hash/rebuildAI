
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import "./messaging.css";

const statusLabel = {
  pending: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  proposed: "New time proposed",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};

const fmtTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

export function MessagingWorkspace({ role, service }) {
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [messages, setMessages] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [activeTab, setActiveTab] = useState("messages");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [requestDate, setRequestDate] = useState("");
  const [requestTime, setRequestTime] = useState("11:00");
  const [alternateDate, setAlternateDate] = useState("");
  const [alternateTime, setAlternateTime] = useState("15:00");
  const [visitors, setVisitors] = useState("2");
  const [requestNote, setRequestNote] = useState("");

  const [proposeFor, setProposeFor] = useState("");
  const [proposeDate, setProposeDate] = useState("");
  const [proposeTime, setProposeTime] = useState("11:00");

  const selected = useMemo(
    () => conversations.find((c) => c.id === selectedId),
    [conversations, selectedId]
  );

  const refresh = useCallback(async () => {
    setError("");

    try {
      const [conversationData, inspectionData] = await Promise.all([
        service.listConversations(role),
        service.listInspections(role),
      ]);

      setConversations(conversationData);
      setInspections(inspectionData);

      setSelectedId((current) => {
        if (
          current &&
          conversationData.some((conversation) => conversation.id === current)
        ) {
          return current;
        }

        return conversationData[0]?.id || "";
      });
    } catch (e) {
      setError(e.message || "Unable to load messaging.");
    } finally {
      setLoading(false);
    }
  }, [role, service]);

  const loadMessages = useCallback(async () => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    try {
      const data = await service.listMessages(selectedId, role);
      setMessages(data);
    } catch (e) {
      setError(e.message || "Unable to load messages.");
    }
  }, [selectedId, role, service]);

  useEffect(() => {
    const id = setTimeout(() => { refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  useEffect(() => {
    const id = setTimeout(() => { loadMessages(); }, 0);
    return () => clearTimeout(id);
  }, [loadMessages]);

  // Connect to live message and inspection updates.
  useEffect(() => {
    if (!selectedId || !service.connectToConversation) {
      return;
    }

    let active = true;

    const handleMessage = (message) => {
      if (!active) return;

      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) {
          return current;
        }

        return [...current, message];
      });

      refresh();
    };

    const handleInspection = () => {
      if (active) {
        refresh();
      }
    };

    const disconnect = service.connectToConversation(
      selectedId,
      role,
      handleMessage,
      handleInspection
    );

    return () => {
      active = false;
      if (typeof disconnect === "function") {
        disconnect();
      }
    };
  }, [selectedId, role, service, refresh]);

  const sendMessage = async (event) => {
    event.preventDefault();

    if (!messageText.trim() || !selectedId || busy) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await service.sendMessage(selectedId, {
        text: messageText,
        senderRole: role,
      });

      setMessageText("");
      await loadMessages();
      await refresh();
    } catch (e) {
      setError(e.message || "Message could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const createRequest = async (event) => {
    event.preventDefault();

    if (!selected || !requestDate || busy) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await service.createInspection({
        conversationId: selected.id,
        listingId: selected.listingId,
        buyerId: selected.buyerId,
        sellerId: selected.sellerId,
        date: requestDate,
        time: requestTime,
        slots: [{ date: requestDate, time: requestTime }, ...(alternateDate ? [{ date: alternateDate, time: alternateTime }] : [])],
        visitors: Number(visitors),
        note: requestNote,
      });

      setRequestNote("");
      setActiveTab("inspections");

      await refresh();
    } catch (e) {
      setError(e.message || "Could not request inspection.");
    } finally {
      setBusy(false);
    }
  };

  const respond = async (id, action, extra = {}) => {
    setBusy(true);
    setError("");

    try {
      await service.respondToInspection(id, {
        action,
        ...extra,
      });

      setProposeFor("");
      await refresh();
    } catch (e) {
      setError(e.message || "Could not update inspection.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (id) => {
    setBusy(true);
    setError("");

    try {
      await service.confirmInspection(id);
      await refresh();
    } catch (e) {
      setError(e.message || "Could not confirm inspection.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this inspection request?")) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await service.cancelInspection(id, role);
      await refresh();
    } catch (e) {
      setError(e.message || "Could not cancel inspection.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="rb-connect-shell">
        <p>Loading messages…</p>
      </div>
    );
  }

  return (
    <main className="rb-connect-shell">
      <header className="rb-connect-heading">
        <div>
          <div className="rb-connect-eyebrow">
            REBUILD AI · {role.toUpperCase()} WORKSPACE
          </div>

          <h1>Messages & inspections</h1>

          <p>
            Discuss materials and arrange physical verification before making
            a decision.
          </p>
        </div>

        <div className="rb-connect-role">
          {role === "buyer" ? "Buyer" : "Seller"} workspace
        </div>
      </header>

      {error && (
        <div className="rb-connect-error" role="alert">
          {error}
        </div>
      )}

      <div className="rb-connect-tabs" role="tablist">
        <button
          className={activeTab === "messages" ? "active" : ""}
          onClick={() => setActiveTab("messages")}
        >
          Messages
        </button>

        <button
          className={activeTab === "inspections" ? "active" : ""}
          onClick={() => setActiveTab("inspections")}
        >
          Inspections <span>{inspections.length}</span>
        </button>
      </div>

      {activeTab === "messages" ? (
        <section className="rb-connect-layout">
          <aside className="rb-connect-inbox">
            <div className="rb-connect-panel-title">
              <h2>Conversations</h2>
              <span>{conversations.length}</span>
            </div>

            {conversations.length === 0 ? (
              <p className="rb-connect-muted">No conversations yet.</p>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  className={`rb-connect-conversation ${
                    selectedId === conversation.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedId(conversation.id)}
                >
                  <span className="rb-connect-avatar">
                    {(conversation.displayName || "?").slice(0, 1)}
                  </span>

                  <span className="rb-connect-conversation-copy">
                    <strong>{conversation.displayName}</strong>

                    <small>{conversation.listingTitle}</small>

                    <small className="rb-connect-preview">
                      {conversation.preview}
                    </small>
                  </span>

                  <span className="rb-connect-dot" />
                </button>
              ))
            )}
          </aside>

          <section className="rb-connect-chat">
            {selected ? (
              <>
                <div className="rb-connect-chat-header">
                  <div>
                    <h2>{selected.displayName}</h2>
                    <p>
                      {selected.listingTitle} · {selected.listingMeta}
                    </p>
                  </div>

                  <span className="rb-connect-tag">
                    Listing discussion
                  </span>
                </div>

                <div className="rb-connect-material-strip">
                  <span className="rb-connect-material-icon">▧</span>

                  <span>
                    <strong>{selected.listingTitle}</strong>
                    <small>{selected.listingMeta}</small>
                  </span>
                </div>

                <div className="rb-connect-message-list">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`rb-connect-message-row ${
                        message.senderRole === role ? "mine" : ""
                      }`}
                    >
                      <div className="rb-connect-bubble">
                        <p>{message.text}</p>
                        <time>{fmtTime(message.createdAt)}</time>
                      </div>
                    </div>
                  ))}

                  {messages.length === 0 && (
                    <p className="rb-connect-muted">
                      Start the conversation about this material.
                    </p>
                  )}
                </div>

                <form
                  className="rb-connect-composer"
                  onSubmit={sendMessage}
                >
                  <input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Ask about condition, quantity, price or availability…"
                    aria-label="Message"
                  />

                  <button
                    type="submit"
                    disabled={busy || !messageText.trim()}
                  >
                    Send
                  </button>
                </form>

                {role === "buyer" && (
                  <form
                    className="rb-connect-request"
                    onSubmit={createRequest}
                  >
                    <div>
                      <strong>Want to inspect this material?</strong>
                      <p>Request a physical visit with the seller.</p>
                    </div>

                    <div className="rb-connect-form-grid">
                      <label>
                        Date
                        <input
                          type="date"
                          min={new Date().toISOString().slice(0, 10)}
                          value={requestDate}
                          onChange={(e) => setRequestDate(e.target.value)}
                          required
                        />
                      </label>

                      <label>
                        Time
                        <input
                          type="time"
                          value={requestTime}
                          onChange={(e) => setRequestTime(e.target.value)}
                          required
                        />
                      </label>

                      <label>
                        Alternative date (optional)
                        <input
                          type="date"
                          min={new Date().toISOString().slice(0, 10)}
                          value={alternateDate}
                          onChange={(e) => setAlternateDate(e.target.value)}
                        />
                      </label>

                      <label>
                        Alternative time
                        <input
                          type="time"
                          value={alternateTime}
                          onChange={(e) => setAlternateTime(e.target.value)}
                          disabled={!alternateDate}
                        />
                      </label>

                      <label>
                        Visitors
                        <select
                          value={visitors}
                          onChange={(e) => setVisitors(e.target.value)}
                        >
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                        </select>
                      </label>
                    </div>

                    <textarea
                      value={requestNote}
                      onChange={(e) => setRequestNote(e.target.value)}
                      placeholder="What would you like to inspect? (optional)"
                      rows="2"
                    />

                    <button
                      type="submit"
                      disabled={busy || !requestDate}
                    >
                      Request inspection
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="rb-connect-empty">
                <h2>Select a conversation</h2>
                <p>
                  Choose a buyer or seller conversation to view messages.
                </p>
              </div>
            )}
          </section>
        </section>
      ) : (
        <section className="rb-connect-inspection-list">
          <div className="rb-connect-panel-title">
            <h2>
              {role === "buyer"
                ? "My inspection requests"
                : "Inspection requests from buyers"}
            </h2>
          </div>

          {inspections.length === 0 ? (
            <p className="rb-connect-muted">
              No inspection requests yet.
            </p>
          ) : (
            inspections.map((item) => (
              <article
                className="rb-connect-inspection-card"
                key={item.id}
              >
                <div className="rb-connect-inspection-top">
                  <div>
                    <h3>{item.listingTitle}</h3>

                    <p>
                      {role === "buyer"
                        ? "Seller inspection appointment"
                        : `Buyer: ${item.buyerName || "Buyer"}`}
                    </p>
                  </div>

                  <span className={`rb-connect-status ${item.status}`}>
                    {statusLabel[item.status] || item.status}
                  </span>
                </div>

                <div className="rb-connect-inspection-meta">
                  <span>
                    Requested: {item.date || "Date pending"} ·{" "}
                    {item.time || "Time pending"}
                  </span>

                  <span>Visitors: {item.visitors}</span>
                </div>

                {item.note && (
                  <p className="rb-connect-note">“{item.note}”</p>
                )}

                {item.status === "proposed" && (
                  <p className="rb-connect-proposed">
                    Seller proposed: {item.proposedDate} at{" "}
                    {item.proposedTime}
                  </p>
                )}

                {item.sellerNote && (
                  <p className="rb-connect-note">
                    Seller note: {item.sellerNote}
                  </p>
                )}

                <div className="rb-connect-actions">
                  {role === "seller" && item.status === "pending" && (
                    <>
                      <button
                        disabled={busy}
                        onClick={() => respond(item.id, "accept")}
                      >
                        Accept
                      </button>

                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          setProposeFor(
                            proposeFor === item.id ? "" : item.id
                          )
                        }
                      >
                        Suggest another time
                      </button>

                      <button
                        className="danger"
                        disabled={busy}
                        onClick={() => respond(item.id, "decline")}
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {role === "seller" && proposeFor === item.id && (
                    <form
                      className="rb-connect-propose-form"
                      onSubmit={(e) => {
                        e.preventDefault();

                        respond(item.id, "propose", {
                          date: proposeDate,
                          time: proposeTime,
                        });
                      }}
                    >
                      <label>
                        New date
                        <input
                          type="date"
                          min={new Date().toISOString().slice(0, 10)}
                          value={proposeDate}
                          onChange={(e) => setProposeDate(e.target.value)}
                          required
                        />
                      </label>

                      <label>
                        New time
                        <input
                          type="time"
                          value={proposeTime}
                          onChange={(e) => setProposeTime(e.target.value)}
                          required
                        />
                      </label>

                      <button disabled={busy}>
                        Send proposed time
                      </button>
                    </form>
                  )}

                  {role === "buyer" && item.status === "proposed" && (
                    <button
                      disabled={busy}
                      onClick={() => confirm(item.id)}
                    >
                      Confirm proposed time
                    </button>
                  )}

                  {[
                    "pending",
                    "proposed",
                    "accepted",
                    "confirmed",
                  ].includes(item.status) && (
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => cancel(item.id)}
                    >
                      Cancel request
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      <p className="rb-connect-demo-notice">
        Messages and inspection requests are saved securely to your account.
      </p>
    </main>
  );
}

export default MessagingWorkspace;
