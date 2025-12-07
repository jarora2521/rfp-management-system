import { useEffect, useState } from "react";

const API_BASE = "http://localhost:4000";

function App() {
  // RFP state
  const [rfpText, setRfpText] = useState("");
  const [createdRfp, setCreatedRfp] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [rfpList, setRfpList] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");

  // Vendor state
  const [vendors, setVendors] = useState([]);
  const [vendorLoading, setVendorLoading] = useState(false);
  const [vendorError, setVendorError] = useState("");
  const [vendorForm, setVendorForm] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [vendorSaving, setVendorSaving] = useState(false);

  // Proposals & comparison state
  const [selectedRfpId, setSelectedRfpId] = useState("");
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [proposalEmailText, setProposalEmailText] = useState("");
  const [proposalError, setProposalError] = useState("");
  const [proposalLoading, setProposalLoading] = useState(false);
  const [proposals, setProposals] = useState([]);

  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonError, setComparisonError] = useState("");
  const [comparisonResult, setComparisonResult] = useState(null);

  // Send-email state
  const [sendEmailLoading, setSendEmailLoading] = useState(false);
  const [sendEmailError, setSendEmailError] = useState("");
  const [sendEmailInfo, setSendEmailInfo] = useState(null);

  // NEW: which "page" is visible
  const [activeTab, setActiveTab] = useState("rfps"); // "rfps" | "vendors" | "proposals"

  // Load all RFPs and vendors when page loads
  useEffect(() => {
    fetchRfps();
    fetchVendors();
  }, []);

  // When RFP list changes and nothing selected, select first RFP
  useEffect(() => {
    if (!selectedRfpId && rfpList.length > 0) {
      setSelectedRfpId(rfpList[0].id);
    }
  }, [rfpList, selectedRfpId]);

  // When vendor list changes and nothing selected, select first vendor
  useEffect(() => {
    if (!selectedVendorId && vendors.length > 0) {
      setSelectedVendorId(vendors[0].id);
    }
  }, [vendors, selectedVendorId]);

  // When selected RFP changes, load proposals for it
  useEffect(() => {
    if (selectedRfpId) {
      fetchProposalsForRfp(selectedRfpId);
      setComparisonResult(null);
      setComparisonError("");
    }
  }, [selectedRfpId]);

  async function fetchRfps() {
    try {
      setListError("");
      setListLoading(true);
      const res = await fetch(`${API_BASE}/api/rfps`);
      if (!res.ok) {
        throw new Error("Failed to fetch RFPs");
      }
      const data = await res.json();
      setRfpList(data);
    } catch (err) {
      console.error(err);
      setListError(err.message || "Failed to load RFPs");
    } finally {
      setListLoading(false);
    }
  }

  async function handleCreateRfpFromText(e) {
    e.preventDefault();
    setError("");
    setCreatedRfp(null);

    if (!rfpText.trim()) {
      setError("Please enter some text describing what you want to buy.");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${API_BASE}/api/rfps/from-text`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: rfpText }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create RFP from text");
      }

      const data = await res.json();
      setCreatedRfp(data.rfp);

      // Put new RFP at top of list and select it
      setRfpList((prev) => [data.rfp, ...prev]);
      setSelectedRfpId(data.rfp.id);
      setRfpText("");
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function fetchVendors() {
    try {
      setVendorError("");
      setVendorLoading(true);
      const res = await fetch(`${API_BASE}/api/vendors`);
      if (!res.ok) {
        throw new Error("Failed to fetch vendors");
      }
      const data = await res.json();
      setVendors(data);
    } catch (err) {
      console.error(err);
      setVendorError(err.message || "Failed to load vendors");
    } finally {
      setVendorLoading(false);
    }
  }

  async function handleCreateVendor(e) {
    e.preventDefault();
    setVendorError("");

    if (!vendorForm.name.trim() || !vendorForm.email.trim()) {
      setVendorError("Name and email are required.");
      return;
    }

    try {
      setVendorSaving(true);
      const res = await fetch(`${API_BASE}/api/vendors`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(vendorForm),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to create vendor");
      }

      // Add new vendor to list & select it
      setVendors((prev) => [data, ...prev]);
      setSelectedVendorId(data.id);

      // Clear form
      setVendorForm({
        name: "",
        email: "",
        phone: "",
        notes: "",
      });
    } catch (err) {
      console.error(err);
      setVendorError(err.message || "Something went wrong creating vendor");
    } finally {
      setVendorSaving(false);
    }
  }

  async function fetchProposalsForRfp(rfpId) {
    try {
      setProposalError("");
      const res = await fetch(
        `${API_BASE}/api/proposals?rfpId=${encodeURIComponent(rfpId)}`
      );
      if (!res.ok) {
        if (res.status === 400) {
          setProposals([]);
          return;
        }
        throw new Error("Failed to fetch proposals");
      }
      const data = await res.json();
      setProposals(data);
    } catch (err) {
      console.error(err);
      setProposalError(err.message || "Failed to load proposals");
      setProposals([]);
    }
  }

  async function handleCreateProposalFromEmail(e) {
    e.preventDefault();
    setProposalError("");
    setComparisonResult(null);

    if (!selectedRfpId) {
      setProposalError("Please select an RFP first.");
      return;
    }
    if (!selectedVendorId) {
      setProposalError("Please select a vendor first.");
      return;
    }
    if (!proposalEmailText.trim()) {
      setProposalError("Please paste the vendor email text.");
      return;
    }

    try {
      setProposalLoading(true);

      const res = await fetch(`${API_BASE}/api/proposals/from-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rfpId: selectedRfpId,
          vendorId: selectedVendorId,
          rawEmailText: proposalEmailText,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to create proposal from email");
      }

      setProposals((prev) => [data.proposal, ...prev]);
      setProposalEmailText("");
    } catch (err) {
      console.error(err);
      setProposalError(err.message || "Something went wrong creating proposal");
    } finally {
      setProposalLoading(false);
    }
  }

  async function handleRunComparison() {
    setComparisonError("");
    setComparisonResult(null);

    if (!selectedRfpId) {
      setComparisonError("Please select an RFP first.");
      return;
    }
    if (proposals.length === 0) {
      setComparisonError("No proposals for this RFP yet.");
      return;
    }

    try {
      setComparisonLoading(true);
      const res = await fetch(
        `${API_BASE}/api/rfps/${encodeURIComponent(selectedRfpId)}/comparison`
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to compare proposals");
      }

      setComparisonResult(data.aiComparison);
    } catch (err) {
      console.error(err);
      setComparisonError(err.message || "Something went wrong");
    } finally {
      setComparisonLoading(false);
    }
  }

  async function handleSendRfpEmail() {
    setSendEmailError("");
    setSendEmailInfo(null);

    if (!selectedRfpId) {
      setSendEmailError("Please select an RFP first.");
      return;
    }
    if (!selectedVendorId) {
      setSendEmailError("Please select a vendor first.");
      return;
    }

    try {
      setSendEmailLoading(true);

      const res = await fetch(
        `${API_BASE}/api/rfps/${encodeURIComponent(selectedRfpId)}/send-emails`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            vendorIds: [selectedVendorId],
          }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Failed to send RFP email");
      }

      setSendEmailInfo(data);
    } catch (err) {
      console.error(err);
      setSendEmailError(err.message || "Something went wrong sending email");
    } finally {
      setSendEmailLoading(false);
    }
  }

  const currentRfp = rfpList.find((r) => r.id === selectedRfpId);
  const currentVendor = vendors.find((v) => v.id === selectedVendorId);

  // Small helper to style the tab buttons
  function tabButton(label, key) {
    const isActive = activeTab === key;
    return (
      <button
        type="button"
        onClick={() => setActiveTab(key)}
        style={{
          flex: 1,
          padding: "8px 12px",
          borderRadius: "9999px",
          border: isActive ? "1px solid #2563eb" : "1px solid #e5e7eb",
          backgroundColor: isActive ? "#2563eb" : "white",
          color: isActive ? "white" : "#374151",
          fontSize: "14px",
          fontWeight: 500,
          cursor: "pointer",
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        backgroundColor: "#f3f4f6",
        padding: "24px",
      }}
    >
      <div
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
          backgroundColor: "white",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 10px 25px rgba(0,0,0,0.06)",
          color: "#111827",
        }}
      >
        {/* HEADER */}
        <h1 style={{ fontSize: "26px", marginBottom: "4px" }}>
          AI-powered RFP Management
        </h1>
        <p style={{ marginBottom: "16px", color: "#4b5563", fontSize: "14px" }}>
          End-to-end workflow: create RFPs from natural language, manage
          vendors, send RFPs via email, paste vendor replies, and let AI extract
          and compare proposals.
        </p>

        {/* TOP TABS / NAVIGATION */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            padding: "4px",
            borderRadius: "9999px",
            backgroundColor: "#f3f4f6",
            marginBottom: "16px",
          }}
        >
          {tabButton("1. RFPs", "rfps")}
          {tabButton("2. Vendors & Email", "vendors")}
          {tabButton("3. Proposals & AI", "proposals")}
        </div>

        {/* CONTEXT STRIP */}
        <div
          style={{
            marginBottom: "16px",
            padding: "8px 10px",
            borderRadius: "8px",
            backgroundColor: "#f9fafb",
            border: "1px solid #e5e7eb",
            fontSize: "13px",
            color: "#4b5563",
          }}
        >
          <strong>Current selection:</strong>{" "}
          RFP:{" "}
          <span style={{ fontWeight: 600 }}>
            {currentRfp ? currentRfp.title : "none"}
          </span>{" "}
          · Vendor:{" "}
          <span style={{ fontWeight: 600 }}>
            {currentVendor ? currentVendor.name : "none"}
          </span>
        </div>

        {/* -------- TAB 1: RFPs -------- */}
        {activeTab === "rfps" && (
          <>
            <section style={{ marginBottom: "24px" }}>
              <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>
                Step 1: Create RFP from plain English
              </h2>
              <p
                style={{
                  marginBottom: "8px",
                  color: "#6b7280",
                  fontSize: "14px",
                }}
              >
                Describe what you want to buy. The backend converts it into a
                structured RFP using the OpenAI API.
              </p>

              <form onSubmit={handleCreateRfpFromText}>
                <textarea
                  rows={4}
                  placeholder="Example: I need to procure laptops and monitors for our new office. Budget is $50,000 total. Need delivery within 30 days..."
                  value={rfpText}
                  onChange={(e) => setRfpText(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1px solid #d1d5db",
                    resize: "vertical",
                    fontFamily: "inherit",
                    marginBottom: "12px",
                    backgroundColor: "#020617",
                    color: "white",
                  }}
                />

                {error && (
                  <div
                    style={{
                      marginBottom: "12px",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      backgroundColor: "#fee2e2",
                      color: "#991b1b",
                      fontSize: "14px",
                    }}
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: loading ? "#9ca3af" : "#2563eb",
                    color: "white",
                    fontWeight: 500,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                >
                  {loading ? "Creating RFP..." : "Create RFP from text (AI)"}
                </button>
              </form>
            </section>

            <section
              style={{
                borderTop: "1px solid #e5e7eb",
                paddingTop: "16px",
              }}
            >
              <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>
                All RFPs (select one to work with)
              </h2>

              {listLoading && <p>Loading RFPs...</p>}
              {listError && (
                <p style={{ color: "#b91c1c" }}>Error: {listError}</p>
              )}

              {!listLoading && !listError && rfpList.length === 0 && (
                <p style={{ color: "#6b7280" }}>No RFPs yet.</p>
              )}

              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  marginTop: "8px",
                }}
              >
                {rfpList.map((rfp) => (
                  <li
                    key={rfp.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border:
                        rfp.id === selectedRfpId
                          ? "2px solid #2563eb"
                          : "1px solid #e5e7eb",
                      marginBottom: "8px",
                      backgroundColor:
                        rfp.id === selectedRfpId ? "#eef2ff" : "#f9fafb",
                      cursor: "pointer",
                    }}
                    onClick={() => setSelectedRfpId(rfp.id)}
                  >
                    <div style={{ fontWeight: 600 }}>{rfp.title}</div>
                    <div style={{ fontSize: "14px", color: "#4b5563" }}>
                      Budget:{" "}
                      {rfp.budget != null ? `$${rfp.budget}` : "N/A"} | Delivery:{" "}
                      {rfp.deliveryDays != null
                        ? `${rfp.deliveryDays} days`
                        : "N/A"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#6b7280" }}>
                      ID: {rfp.id}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* -------- TAB 2: VENDORS & EMAIL -------- */}
        {activeTab === "vendors" && (
          <section>
            <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>
              Step 2: Manage vendors & send RFP emails
            </h2>
            <p
              style={{
                marginBottom: "12px",
                color: "#6b7280",
                fontSize: "14px",
              }}
            >
              Add vendors once, then select an RFP and a vendor to email them
              the structured RFP. Emails are sent via Mailtrap SMTP in this
              demo.
            </p>

            {/* create vendor */}
            <form
              onSubmit={handleCreateVendor}
              style={{
                marginBottom: "16px",
                padding: "12px",
                borderRadius: "8px",
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  marginBottom: "8px",
                }}
              >
                <input
                  type="text"
                  placeholder="Vendor name"
                  value={vendorForm.name}
                  onChange={(e) =>
                    setVendorForm((f) => ({ ...f, name: e.target.value }))
                  }
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                  }}
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={vendorForm.email}
                  onChange={(e) =>
                    setVendorForm((f) => ({ ...f, email: e.target.value }))
                  }
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  marginBottom: "8px",
                }}
              >
                <input
                  type="text"
                  placeholder="Phone (optional)"
                  value={vendorForm.phone}
                  onChange={(e) =>
                    setVendorForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                  }}
                />
                <input
                  type="text"
                  placeholder="Notes (optional)"
                  value={vendorForm.notes}
                  onChange={(e) =>
                    setVendorForm((f) => ({ ...f, notes: e.target.value }))
                  }
                  style={{
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db",
                  }}
                />
              </div>

              {vendorError && (
                <div
                  style={{
                    marginBottom: "8px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontSize: "13px",
                  }}
                >
                  {vendorError}
                </div>
              )}

              <button
                type="submit"
                disabled={vendorSaving}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: vendorSaving ? "#9ca3af" : "#16a34a",
                  color: "white",
                  fontWeight: 500,
                  cursor: vendorSaving ? "not-allowed" : "pointer",
                }}
              >
                {vendorSaving ? "Saving vendor..." : "Add vendor"}
              </button>
            </form>

            {/* vendor list */}
            {vendorLoading && <p>Loading vendors...</p>}
            {!vendorLoading && vendors.length === 0 && (
              <p style={{ color: "#6b7280" }}>No vendors yet.</p>
            )}

            <ul style={{ listStyle: "none", padding: 0, marginTop: "8px" }}>
              {vendors.map((v) => (
                <li
                  key={v.id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border:
                      v.id === selectedVendorId
                        ? "2px solid #16a34a"
                        : "1px solid #e5e7eb",
                    marginBottom: "8px",
                    backgroundColor:
                      v.id === selectedVendorId ? "#ecfdf3" : "#f9fafb",
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedVendorId(v.id)}
                >
                  <div style={{ fontWeight: 600 }}>{v.name}</div>
                  <div style={{ fontSize: "14px", color: "#4b5563" }}>
                    {v.email} {v.phone ? `• ${v.phone}` : ""}
                  </div>
                  {v.notes && (
                    <div style={{ fontSize: "13px", color: "#6b7280" }}>
                      Notes: {v.notes}
                    </div>
                  )}
                  <div style={{ fontSize: "12px", color: "#9ca3af" }}>
                    ID: {v.id}
                  </div>
                </li>
              ))}
            </ul>

            {/* send RFP email */}
            <div
              style={{
                marginTop: "12px",
                padding: "10px",
                borderRadius: "8px",
                backgroundColor: "#eff6ff",
                border: "1px solid #bfdbfe",
              }}
            >
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: "14px",
                  color: "#1f2937",
                }}
              >
                <strong>Step 2b: Send this RFP to the selected vendor</strong>
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#4b5563",
                }}
              >
                RFP: {currentRfp ? currentRfp.title : "none selected"} · Vendor:{" "}
                {currentVendor ? currentVendor.name : "none selected"}
              </p>

              {sendEmailError && (
                <div
                  style={{
                    marginTop: "6px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontSize: "13px",
                  }}
                >
                  {sendEmailError}
                </div>
              )}

              {sendEmailInfo && (
                <div
                  style={{
                    marginTop: "6px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#dcfce7",
                    color: "#14532d",
                    fontSize: "13px",
                  }}
                >
                  Sent {sendEmailInfo.count} email(s). Check Mailtrap sandbox.
                </div>
              )}

              <button
                type="button"
                onClick={handleSendRfpEmail}
                disabled={
                  sendEmailLoading || !selectedRfpId || !selectedVendorId
                }
                style={{
                  marginTop: "8px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor:
                    sendEmailLoading || !selectedRfpId || !selectedVendorId
                      ? "#9ca3af"
                      : "#2563eb",
                  color: "white",
                  fontWeight: 500,
                  cursor:
                    sendEmailLoading || !selectedRfpId || !selectedVendorId
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {sendEmailLoading
                  ? "Sending RFP email..."
                  : "Send RFP email to selected vendor"}
              </button>
            </div>
          </section>
        )}

        {/* -------- TAB 3: PROPOSALS & AI COMPARISON -------- */}
        {activeTab === "proposals" && (
          <section>
            <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>
              Step 3 & 4: Capture vendor replies & compare with AI
            </h2>
            <p
              style={{
                marginBottom: "12px",
                color: "#6b7280",
                fontSize: "14px",
              }}
            >
              Step 3: Paste a vendor email reply and let AI extract structured
              proposal data. Step 4: Run AI comparison to see scores and a
              recommended vendor for the selected RFP.
            </p>

            {/* create proposal from email */}
            <form
              onSubmit={handleCreateProposalFromEmail}
              style={{
                marginBottom: "16px",
                padding: "12px",
                borderRadius: "8px",
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  marginBottom: "8px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "4px",
                    }}
                  >
                    RFP
                  </label>
                  <select
                    value={selectedRfpId}
                    onChange={(e) => setSelectedRfpId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                    }}
                  >
                    <option value="">Select RFP</option>
                    {rfpList.map((rfp) => (
                      <option key={rfp.id} value={rfp.id}>
                        {rfp.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "13px",
                      marginBottom: "4px",
                    }}
                  >
                    Vendor
                  </label>
                  <select
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #d1d5db",
                    }}
                  >
                    <option value="">Select vendor</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label
                style={{
                  display: "block",
                  fontSize: "13px",
                  marginBottom: "4px",
                }}
              >
                Vendor email text
              </label>
              <textarea
                rows={4}
                placeholder="Paste the vendor's email reply here..."
                value={proposalEmailText}
                onChange={(e) => setProposalEmailText(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "1px solid #d1d5db",
                  marginBottom: "8px",
                  fontFamily: "inherit",
                }}
              />

              {proposalError && (
                <div
                  style={{
                    marginBottom: "8px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontSize: "13px",
                  }}
                >
                  {proposalError}
                </div>
              )}

              <button
                type="submit"
                disabled={proposalLoading}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: proposalLoading ? "#9ca3af" : "#7c3aed",
                  color: "white",
                  fontWeight: 500,
                  cursor: proposalLoading ? "not-allowed" : "pointer",
                }}
              >
                {proposalLoading
                  ? "Creating proposal from email..."
                  : "Create proposal from email (AI)"}
              </button>
            </form>

            {/* proposals list */}
            <div style={{ marginBottom: "16px" }}>
              <h3 style={{ fontSize: "16px", marginBottom: "4px" }}>
                Proposals for selected RFP
              </h3>
              {proposals.length === 0 ? (
                <p style={{ color: "#6b7280", fontSize: "14px" }}>
                  No proposals yet for this RFP.
                </p>
              ) : (
                <ul
                  style={{
                    listStyle: "none",
                    padding: 0,
                    marginTop: "4px",
                  }}
                >
                  {proposals.map((p) => (
                    <li
                      key={p.id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid #e5e7eb",
                        marginBottom: "8px",
                        backgroundColor: "#f9fafb",
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>
                        {p.vendor?.name || "Vendor"}
                      </div>
                      <div style={{ fontSize: "14px", color: "#4b5563" }}>
                        Total price:{" "}
                        {p.totalPrice != null ? `$${p.totalPrice}` : "N/A"} |{" "}
                        Delivery:{" "}
                        {p.deliveryDays != null
                          ? `${p.deliveryDays} days`
                          : "N/A"}{" "}
                        | Warranty:{" "}
                        {p.warrantyMonths != null
                          ? `${p.warrantyMonths} months`
                          : "N/A"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#6b7280" }}>
                        Payment terms: {p.paymentTerms || "N/A"}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* comparison */}
            <div>
              {comparisonError && (
                <div
                  style={{
                    marginBottom: "8px",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontSize: "13px",
                  }}
                >
                  {comparisonError}
                </div>
              )}

              <button
                type="button"
                disabled={comparisonLoading || proposals.length === 0}
                onClick={handleRunComparison}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor:
                    comparisonLoading || proposals.length === 0
                      ? "#9ca3af"
                      : "#2563eb",
                  color: "white",
                  fontWeight: 500,
                  cursor:
                    comparisonLoading || proposals.length === 0
                      ? "not-allowed"
                      : "pointer",
                  marginBottom: "12px",
                }}
              >
                {comparisonLoading
                  ? "Running AI comparison..."
                  : "Run AI comparison for this RFP"}
              </button>

              {comparisonResult && (
                <div
                  style={{
                    marginTop: "8px",
                    padding: "12px",
                    borderRadius: "10px",
                    backgroundColor: "#eff6ff",
                    border: "1px solid #bfdbfe",
                  }}
                >
                  <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>
                    AI Recommendation
                  </h3>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Recommended vendor ID:</strong>{" "}
                    {comparisonResult.recommendedVendorId}
                  </p>
                  <p style={{ margin: "4px 0" }}>
                    <strong>Reason:</strong> {comparisonResult.reason}
                  </p>
                  {comparisonResult.notes && (
                    <p style={{ margin: "4px 0" }}>
                      <strong>Notes:</strong> {comparisonResult.notes}
                    </p>
                  )}

                  <h4 style={{ marginTop: "10px", marginBottom: "4px" }}>
                    Per-vendor scores
                  </h4>
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: 0,
                    }}
                  >
                    {comparisonResult.perVendor?.map((pv) => (
                      <li
                        key={pv.vendorId}
                        style={{
                          padding: "8px",
                          borderRadius: "8px",
                          border: "1px solid #dbeafe",
                          marginBottom: "6px",
                          backgroundColor: "white",
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>
                          {pv.vendorName} (score: {pv.score})
                        </div>
                        <div style={{ fontSize: "13px", color: "#4b5563" }}>
                          {pv.summary}
                        </div>
                        {pv.pros && pv.pros.length > 0 && (
                          <div
                            style={{
                              marginTop: "4px",
                              fontSize: "12px",
                              color: "#16a34a",
                            }}
                          >
                            Pros: {pv.pros.join(", ")}
                          </div>
                        )}
                        {pv.cons && pv.cons.length > 0 && (
                          <div
                            style={{
                              marginTop: "2px",
                              fontSize: "12px",
                              color: "#b91c1c",
                            }}
                          >
                            Cons: {pv.cons.join(", ")}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default App;
