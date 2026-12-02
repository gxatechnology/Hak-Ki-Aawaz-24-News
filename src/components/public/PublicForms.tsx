"use client";

import React, { useState } from "react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("News tip");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<{ status: "idle" | "busy" | "ok" | "err"; msg: string }>({
    status: "idle",
    msg: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ status: "busy", msg: "" });
    try {
      const res = await fetch("/api/public/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formType: "contact", name, topic, mobile, email, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ status: "err", msg: data.error || "Submission failed" });
        return;
      }
      setState({ status: "ok", msg: data.message });
      setName("");
      setMobile("");
      setEmail("");
      setMessage("");
    } catch {
      setState({ status: "err", msg: "Network error" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">संदेश भेजें · Send a Message</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold">नाम / Your name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">विषय / Topic *</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm">
            <option value="News tip">News tip</option>
            <option value="Advertising">Advertising</option>
            <option value="Correction or complaint">Correction or complaint</option>
            <option value="Membership">Membership</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">मोबाइल / Mobile</label>
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">ईमेल / Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold">संदेश / Message *</label>
        <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      </div>
      <button type="submit" disabled={state.status === "busy"} className="rounded-md bg-[var(--accent-crimson)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-crimson-hover)] disabled:opacity-50">
        {state.status === "busy" ? "भेजा जा रहा है..." : "संदेश भेजें"}
      </button>
      {state.msg && (
        <p className={`text-sm font-semibold ${state.status === "ok" ? "text-emerald-600" : "text-[var(--accent-crimson)]"}`}>
          {state.msg}
        </p>
      )}
    </form>
  );
}

export function MembershipForm() {
  const [form, setForm] = useState({
    fullName: "",
    guardianName: "",
    mobile: "",
    email: "",
    city: "",
    state: "",
    pincode: "",
    occupation: "",
    address: "",
    contribution: "",
    aadhaarNumber: "",
    panNumber: "",
    acceptedTerms: false,
  });
  const [state, setState] = useState<{ status: "idle" | "busy" | "ok" | "err"; msg: string }>({
    status: "idle",
    msg: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ status: "busy", msg: "" });
    try {
      const res = await fetch("/api/public/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formType: "membership", ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ status: "err", msg: data.error || "Please verify all fields" });
        return;
      }
      setState({ status: "ok", msg: data.message });
    } catch {
      setState({ status: "err", msg: "Network error" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">सदस्यता आवेदन फॉर्म</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="m-fullName" className="mb-1 block text-xs font-semibold">पूरा नाम *</label>
          <input id="m-fullName" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-guardian" className="mb-1 block text-xs font-semibold">पिता / अभिभावक का नाम (वैकल्पिक)</label>
          <input id="m-guardian" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-mobile" className="mb-1 block text-xs font-semibold">मोबाइल नंबर *</label>
          <input id="m-mobile" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-email" className="mb-1 block text-xs font-semibold">ईमेल *</label>
          <input id="m-email" required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-city" className="mb-1 block text-xs font-semibold">शहर *</label>
          <input id="m-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-state" className="mb-1 block text-xs font-semibold">राज्य *</label>
          <input id="m-state" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-pin" className="mb-1 block text-xs font-semibold">पिनकोड (6 अंक) *</label>
          <input id="m-pin" required value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-occ" className="mb-1 block text-xs font-semibold">व्यवसाय (वैकल्पिक)</label>
          <input id="m-occ" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-aadhaar" className="mb-1 block text-xs font-semibold">12-अंकीय आधार नंबर (मास्क कर सुरक्षित रखा जाता है) *</label>
          <input id="m-aadhaar" required value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="m-pan" className="mb-1 block text-xs font-semibold">पैन नंबर (उदा. ABCDE1234F) *</label>
          <input id="m-pan" required value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label htmlFor="m-address" className="mb-1 block text-xs font-semibold">पूरा पता *</label>
        <textarea id="m-address" required rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="m-contribution" className="mb-1 block text-xs font-semibold">आप किस प्रकार योगदान देना चाहेंगे? (वैकल्पिक)</label>
        <textarea id="m-contribution" rows={2} value={form.contribution} onChange={(e) => setForm({ ...form, contribution: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      </div>
      <label className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
        <input type="checkbox" required checked={form.acceptedTerms} onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })} className="mt-1" />
        <span>मैंने सदस्यता नियम और शर्तें पढ़ ली हैं (₹1,000 एक बार का स्वयंसेवी समर्थक शुल्क; यह किसी सरकारी पद का प्रतिनिधित्व नहीं करता)।</span>
      </label>
      <button type="submit" disabled={state.status === "busy"} className="rounded-md bg-[var(--accent-crimson)] px-6 py-2.5 text-sm font-semibold text-white">
        {state.status === "busy" ? "प्रक्रिया में..." : "आवेदन भेजें"}
      </button>
      {state.msg && <p className={`text-sm font-semibold ${state.status === "ok" ? "text-emerald-600" : "text-[var(--accent-crimson)]"}`}>{state.msg}</p>}
    </form>
  );
}

export function CareerForm({ defaultPosition }: { defaultPosition?: string }) {
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    city: "",
    position: defaultPosition || "Reporter / Correspondent",
    experience: "",
    portfolioUrl: "",
    about: "",
  });
  const [state, setState] = useState<{ status: "idle" | "busy" | "ok" | "err"; msg: string }>({
    status: "idle",
    msg: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ status: "busy", msg: "" });
    try {
      const res = await fetch("/api/public/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formType: "career", ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({ status: "err", msg: data.error || "Submission failed" });
        return;
      }
      setState({ status: "ok", msg: data.message });
    } catch {
      setState({ status: "err", msg: "Network error" });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
      <h2 className="text-lg font-bold text-[var(--text-primary)]">Application Form</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <input required placeholder="Full name *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        <input required placeholder="Mobile number *" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        <input required type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
        <select value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm">
          <option>Reporter / Correspondent</option>
          <option>Video Journalist &amp; Editor</option>
          <option>News Anchor</option>
          <option>Content Writer (Hindi)</option>
          <option>Graphic Designer</option>
          <option>Social Media Manager</option>
          <option>Ads &amp; Partnerships</option>
          <option>Volunteer</option>
          <option>Other / Open application</option>
        </select>
        <input placeholder="Experience (optional)" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      </div>
      <input placeholder="Portfolio or work link (optional)" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      <textarea rows={3} placeholder="About you (optional)" value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
      <button type="submit" disabled={state.status === "busy"} className="rounded-md bg-[var(--accent-crimson)] px-6 py-2.5 text-sm font-semibold text-white">
        {state.status === "busy" ? "Submitting..." : "Submit Application"}
      </button>
      {state.msg && <p className={`text-sm font-semibold ${state.status === "ok" ? "text-emerald-600" : "text-[var(--accent-crimson)]"}`}>{state.msg}</p>}
    </form>
  );
}
