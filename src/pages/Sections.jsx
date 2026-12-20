import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getSheetResource, updateSheetResource } from "../api/client";
import defaults from "../sections.json";

const groups = {
  "Homepage and profile": {
    bio: "Name and profile",
    "profile-photo": "Profile photo",
    biography: "Biography",
    "coach-club": "Coach and club",
    "training-history": "Training history",
    testimonials: "Testimonials",
  },
  Competition: {
    upcoming: "Upcoming and completed tournaments",
    rankings: "Rankings",
    "ranking-records": "PSA records",
    "career-achievements": "Achievements",
    "career-highlights": "Career timeline",
    "competency-blueprint": "Competency blueprint",
  },
  "News and media": {
    articles: "Recent updates, articles and newspapers",
    gallery: "Gallery",
    "press-kit": "Press kit",
  },
  "Partnerships and enquiries": {
    sponsors: "Sponsors",
    packages: "Packages",
    contact: "Contact details",
  },
};
export default function Sections() {
  const [saved, setSaved] = useState(null),
    [draft, setDraft] = useState(null),
    [msg, message] = useState("Loading homepage settings…"),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    getSheetResource("sections")
      .then((v) => {
        if (!v.Introduction) throw Error("Section editor unavailable");
        setSaved(v);
        setDraft(v);
        message("");
      })
      .catch((e) => message(e.message));
  }, []);
  async function save(section) {
    setBusy(true);
    message("Saving…");
    try {
      const value = draft[section];
      const response = await updateSheetResource("sections", 0, {
        section,
        value,
        previous: saved[section],
      });
      if (!response.ok) throw Error("Save could not be verified");
      setSaved({ ...saved, [section]: value });
      message(section + " saved. Refresh the public homepage to see it.");
    } catch (e) {
      message(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div style={{ maxWidth: 900 }}>
      <h1>Website sections</h1>
      <Link to="/letterhead">Official Letterhead · Replace or download PDF</Link>
      <p>Choose a section to update. Save your edits before switching pages.</p>
      {Object.entries(groups).map(([heading, links]) => (
        <section key={heading} style={{ margin: "24px 0" }}>
          <h2>{heading}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {Object.entries(links).map(([url, label]) => (
              <Link
                key={url}
                style={{
                  padding: 12,
                  background: "#19283d",
                  color: "white",
                  borderRadius: 8,
                }}
                to={"/" + url}
              >
                {label}
              </Link>
            ))}
          </div>
        </section>
      ))}
      <h2>Homepage details</h2>
      <p>
        Recognition includes the federation letter and photo. Paste public HTTPS
        links for replacements. Put the newest podium first. For Recommendations, enter the public letter PDF link, and keep correspondence and identifying details private.
      </p>
      <p
        role="status"
        style={{
          position: "sticky",
          top: 0,
          background: "#19283d",
          color: "white",
          padding: 10,
          zIndex: 1,
        }}
      >
        {msg || "Each section saves separately."}
      </p>
      {draft &&
        Object.keys(defaults).map((key) => {
          const list = key === "Podiums" || key === "Recommendations",
            items = list ? draft[key] : [draft[key]];
          const change = (rows) => {
            setDraft({ ...draft, [key]: list ? rows : rows[0] });
            message("Unsaved changes");
          };
          return (
            <details
              key={key}
              style={{
                padding: 18,
                border: "1px solid #8995a5",
                borderRadius: 10,
                marginBottom: 14,
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>
                {key}
                {JSON.stringify(draft[key]) !== JSON.stringify(saved[key])
                  ? " • edited"
                  : ""}
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(key);
                }}
              >
                <fieldset
                  disabled={busy}
                  style={{ border: 0, padding: 0, minWidth: 0 }}
                >
                  {list && (
                    <button
                      type="button"
                      onClick={() =>
                        change([
                          Object.fromEntries(Object.keys(defaults[key][0]).map((field) => [field, ""])),
                          ...items,
                        ])
                      }
                    >
                      {key === "Recommendations" ? "Add recommendation" : "Add podium"}
                    </button>
                  )}
                  {items.map((item, i) => (
                    <div key={i} style={{ margin: "16px 0" }}>
                      {Object.entries(item).filter(([field])=>key!=="Coaching"||field!=="TravelPerDay").map(([field, value]) => (
                        <label
                          key={field}
                          style={{ display: "block", marginBottom: 12 }}
                        >
                          {({HavelocksVenueFee:"Havelocks — per coaching day (LKR)",CRVenueFee:"CR & FC — per coaching day (LKR)",OtherVenueFee:"Other courts — per coaching day (LKR)",StrengthISSACredential:"ISSA fitness coaching qualification",StrengthSports3DCredential:"Sports 3D coaching qualification",StrengthAntiDopingCredential:"WADA anti-doping education certification",StrengthProfessionalExperience:"Former strength and conditioning coaching roles"})[field]||field.replace("URL", " URL")}
                          <textarea
                            required
                            rows={field === "Description" || field === "Quote" ? 5 : 2}
                            style={{
                              display: "block",
                              width: "100%",
                              padding: 10,
                              font: "inherit",
                              color: "#162335",
                              background: "white",
                            }}
                            value={value}
                            onChange={(e) =>
                              change(
                                items.map((x, j) =>
                                  i === j
                                    ? { ...x, [field]: e.target.value }
                                    : x,
                                ),
                              )
                            }
                          />
                        </label>
                      ))}
                      {list && (
                        <>
                          <button
                            type="button"
                            disabled={!i}
                            onClick={() =>
                              change([item, ...items.filter((_, j) => j !== i)])
                            }
                          >
                            Move to top
                          </button>{" "}
                          <button
                            type="button"
                            onClick={() =>
                              change(items.filter((_, j) => j !== i))
                            }
                          >
                            Remove from draft
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                  <button
                    type="submit"
                    style={{
                      padding: 12,
                      background: "#116452",
                      color: "white",
                    }}
                  >
                    Save {key}
                  </button>{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setDraft({ ...draft, [key]: saved[key] });
                      message("Draft reverted");
                    }}
                  >
                    Discard edits
                  </button>
                </fieldset>
              </form>
            </details>
          );
        })}
    </div>
  );
}

