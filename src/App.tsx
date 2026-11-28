import { FormEvent, useEffect, useState } from "react";

type Recommendation = {
  recommendation_id: number;
  scheme_name: string | null;
  confidence_score: number;
  rationale: string;
  official_url: string | null;
};

const TOKEN_KEY = "jansarthi_token";

async function api(path: string, token: string | null, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return body;
}

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_KEY));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [householdId, setHouseholdId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [profile, setProfile] = useState({
    fullName: "",
    gender: "female",
    dateOfBirth: "1998-01-01",
    caste: "OBC",
    occupation: "farmer",
    monthlyIncome: "4000",
    state: "Madhya Pradesh",
    district: "Bhopal",
    rural: true,
    lpg: "none",
    ration: "bpl",
    pregnancy: "no",
    disabilityPercent: "",
    landAcres: "2",
  });

  useEffect(() => {
    if (!token) return;
    api("/api/households/me", token)
      .then((household) => setHouseholdId(household.household_id))
      .catch((error: Error) => setMessage(error.message));
  }, [token]);

  async function authenticate(path: string, event: FormEvent) {
    event.preventDefault();
    setMessage("");
    try {
      const body = await api(path, null, {
        method: "POST",
        body: JSON.stringify({ email, password, household_head_name: profile.fullName || email }),
      });
      localStorage.setItem(TOKEN_KEY, body.token);
      setToken(body.token);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not sign in");
    }
  }

  function update(field: string, value: string | boolean) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function saveHousehold(event: FormEvent) {
    event.preventDefault();
    if (!token || householdId === null) return;
    setMessage("");
    try {
      await api(`/api/households/${householdId}`, token, {
        method: "PATCH",
        body: JSON.stringify({
          household_head_name: profile.fullName,
          lpg_connection: profile.lpg,
          ration_card_category: profile.ration,
        }),
      });
      const memberBody = {
        full_name: profile.fullName,
        relation_to_head: "self",
        gender: profile.gender,
        date_of_birth: profile.dateOfBirth,
        caste_category: profile.caste,
        is_head_of_family: true,
        pregnancy_status: profile.pregnancy,
        disability_percentage: profile.disabilityPercent === "" ? null : Number(profile.disabilityPercent),
        is_disabled: profile.disabilityPercent !== "" && Number(profile.disabilityPercent) > 0,
      };
      const members = await api(`/api/households/${householdId}/members`, token);
      const head = members.find((row: { is_head_of_family: number }) => row.is_head_of_family);
      const member = head
        ? await api(`/api/households/${householdId}/members/${head.member_id}`, token, {
            method: "PATCH",
            body: JSON.stringify(memberBody),
          })
        : await api(`/api/households/${householdId}/members`, token, {
            method: "POST",
            body: JSON.stringify(memberBody),
          });
      const incomeBody = {
        occupation_type: profile.occupation,
        monthly_income: Number(profile.monthlyIncome),
        income_source: "primary",
      };
      const incomes = await api(
        `/api/households/${householdId}/members/${member.member_id}/income`,
        token,
      );
      const primary = incomes.find((row: { income_source: string }) => row.income_source === "primary");
      if (primary) {
        await api(
          `/api/households/${householdId}/members/${member.member_id}/income/${primary.income_id}`,
          token,
          { method: "PATCH", body: JSON.stringify(incomeBody) },
        );
      } else {
        await api(`/api/households/${householdId}/members/${member.member_id}/income`, token, {
          method: "POST",
          body: JSON.stringify(incomeBody),
        });
      }
      const locationBody = {
        location_type: "current",
        district: profile.district,
        state: profile.state,
        is_rural: profile.rural ? 1 : 0,
      };
      const locations = await api(`/api/households/${householdId}/locations`, token);
      const current = locations.find((row: { location_type: string }) => row.location_type === "current");
      if (current) {
        await api(`/api/households/${householdId}/locations/${current.location_id}`, token, {
          method: "PATCH",
          body: JSON.stringify(locationBody),
        });
      } else {
        await api(`/api/households/${householdId}/locations`, token, {
          method: "POST",
          body: JSON.stringify(locationBody),
        });
      }
      const assets = await api(`/api/households/${householdId}/assets`, token);
      const land = assets.find(
        (row: { asset_type: string; ownership_status: string }) =>
          row.asset_type === "land_agricultural" && row.ownership_status === "owned",
      );
      if (land) {
        await api(`/api/households/${householdId}/assets/${land.asset_id}`, token, { method: "DELETE" });
      }
      if (profile.landAcres !== "") {
        await api(`/api/households/${householdId}/assets`, token, {
          method: "POST",
          body: JSON.stringify({
            asset_type: "land_agricultural",
            ownership_status: "owned",
            quantity_or_area: Number(profile.landAcres),
            unit: "acres",
          }),
        });
      }
      setMessage("Household saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the household");
    }
  }

  async function recommend() {
    if (!token || householdId === null) return;
    setMessage("");
    try {
      await api(`/api/households/${householdId}/recommendations/generate`, token, { method: "POST" });
      const rows = await api(`/api/households/${householdId}/recommendations`, token);
      setRecommendations(rows);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load recommendations");
    }
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setHouseholdId(null);
    setRecommendations([]);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-[#22256F]">JanSarthi</h1>
          <p className="text-sm text-slate-600">Find government schemes for your household.</p>
        </div>
        {token && (
          <button className="rounded border px-3 py-1" onClick={signOut} type="button">
            Sign out
          </button>
        )}
      </header>

      {!token && (
        <form className="space-y-3 rounded-xl bg-white p-4 shadow" onSubmit={(event) => authenticate("/api/auth/login", event)}>
          <label className="block">
            Email
            <input className="mt-1 w-full rounded border px-3 py-2" value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </label>
          <label className="block">
            Password
            <input className="mt-1 w-full rounded border px-3 py-2" value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} required />
          </label>
          <div className="flex gap-2">
            <button className="rounded bg-[#22256F] px-4 py-2 text-white" type="submit">Sign in</button>
            <button className="rounded border px-4 py-2" type="button" onClick={(event) => authenticate("/api/auth/register", event)}>Create account</button>
          </div>
        </form>
      )}

      {token && (
        <form className="space-y-3 rounded-xl bg-white p-4 shadow" onSubmit={saveHousehold}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Name<input className="mt-1 w-full rounded border px-3 py-2" value={profile.fullName} onChange={(event) => update("fullName", event.target.value)} required /></label>
            <label>Gender
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.gender} onChange={(event) => update("gender", event.target.value)}>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>Date of birth<input className="mt-1 w-full rounded border px-3 py-2" type="date" value={profile.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} required /></label>
            <label>Category
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.caste} onChange={(event) => update("caste", event.target.value)}>
                {["General", "OBC", "SC", "ST", "Other"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Occupation
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.occupation} onChange={(event) => update("occupation", event.target.value)}>
                {["farmer", "agricultural_labour", "daily_wage_labour", "self_employed", "student", "homemaker", "unemployed", "other"].map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>Monthly income (₹)<input className="mt-1 w-full rounded border px-3 py-2" value={profile.monthlyIncome} onChange={(event) => update("monthlyIncome", event.target.value)} /></label>
            <label>State<input className="mt-1 w-full rounded border px-3 py-2" value={profile.state} onChange={(event) => update("state", event.target.value)} required /></label>
            <label>District<input className="mt-1 w-full rounded border px-3 py-2" value={profile.district} onChange={(event) => update("district", event.target.value)} required /></label>
            <label>LPG connection
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.lpg} onChange={(event) => update("lpg", event.target.value)}>
                <option value="none">None</option>
                <option value="one">One</option>
                <option value="multiple">More than one</option>
              </select>
            </label>
            <label>Ration card
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.ration} onChange={(event) => update("ration", event.target.value)}>
                <option value="apl">APL</option>
                <option value="bpl">BPL</option>
                <option value="antyodaya">Antyodaya</option>
                <option value="priority household">Priority household</option>
                <option value="none">None</option>
              </select>
            </label>
            <label>Pregnancy
              <select className="mt-1 w-full rounded border px-3 py-2" value={profile.pregnancy} onChange={(event) => update("pregnancy", event.target.value)}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </label>
            <label>Disability %<input className="mt-1 w-full rounded border px-3 py-2" value={profile.disabilityPercent} onChange={(event) => update("disabilityPercent", event.target.value)} placeholder="Leave blank if none" /></label>
            <label>Agricultural land (acres)<input className="mt-1 w-full rounded border px-3 py-2" value={profile.landAcres} onChange={(event) => update("landAcres", event.target.value)} /></label>
            <label className="flex items-center gap-2 pt-6">
              <input type="checkbox" checked={profile.rural} onChange={(event) => update("rural", event.target.checked)} />
              Rural household
            </label>
          </div>
          <div className="flex gap-2">
            <button className="rounded bg-[#22256F] px-4 py-2 text-white" type="submit">Save household</button>
            <button className="rounded border px-4 py-2" type="button" onClick={recommend}>Find schemes</button>
          </div>
        </form>
      )}

      {message && <p className="mt-4 rounded bg-amber-50 px-3 py-2">{message}</p>}

      <section className="mt-6 space-y-3">
        {recommendations.map((item) => (
          <article key={item.recommendation_id} className="rounded-xl bg-white p-4 shadow">
            <h2 className="font-bold">{item.scheme_name || item.rationale.split(":")[0]}</h2>
            <p className="text-sm text-slate-600">Match {Math.round(item.confidence_score * 100)}%</p>
            <p className="mt-1">{item.rationale}</p>
            {item.official_url && <a className="text-[#22256F] underline" href={item.official_url}>Official site</a>}
          </article>
        ))}
      </section>
    </main>
  );
}
