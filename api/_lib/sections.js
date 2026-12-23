const defaults = require("../../src/sections.json");
const { requireAdmin } = require("./auth");
const { getSheetsClient, SHEET_ID: spreadsheetId } = require("./sheetsClient");
const title = "WebsiteSections";
module.exports = async function sections(req, res) {
  if (!requireAdmin(req, res)) return;
  res.setHeader("Cache-Control", "no-store");
  try {
    const sheets = getSheetsClient().spreadsheets;
    const meta = await sheets.get({
      spreadsheetId,
      fields: "sheets.properties.title",
    });
    const exists = meta.data.sheets.some((s) => s.properties.title === title);
    const range = title + "!A:C";
    const rows = exists
      ? (await sheets.values.get({ spreadsheetId, range })).data.values || []
      : [];
    if (rows.length && (rows[0][0] !== "Section" || rows[0][1] !== "Value"))
      throw Error("Unexpected sheet format");
    const data = { ...defaults };
    for (const [key, value] of rows.slice(1))
      if (Object.hasOwn(defaults, key)) data[key] = ['Coaching', 'Squash Pro Shop'].includes(key) ? { ...defaults[key], ...JSON.parse(value) } : JSON.parse(value);
    if (req.method === "GET") return res.json(data);
    if (req.method !== "PUT") return res.status(405).end();
    const { section, value, previous } = req.body || {};
    if (!Object.hasOwn(defaults, section))
      return res.status(400).json({ error: "Unknown section" });
    if (JSON.stringify(previous) !== JSON.stringify(data[section]))
      return res
        .status(409)
        .json({ error: "This section changed. Reload before saving." });
    const list = section === "Podiums" || section === "Recommendations";
    const fields = Object.keys(list ? defaults[section][0] : defaults[section]);
    const items = list ? value : [value];
    if (
      !Array.isArray(items) ||
      !items.every((item) =>
        fields.every(
          (k) =>
            typeof item?.[k] === "string" &&
            item[k].trim() &&
            (!k.endsWith("URL") ||
              /^(https:\/\/[^/\s]+|\/[a-zA-Z0-9_-])/.test(item[k])),
        ),
      )
    )
      return res
        .status(400)
        .json({
          error: "Fill all fields and use HTTPS or local website links.",
        });
    if (section === "Coaching" && !fields.every(k =>
      k.endsWith("Fee") || k === "TravelPerDay"
        ? /^\d{1,7}$/.test(value[k]) && Number(value[k]) >= (k === "TravelPerDay" || k.endsWith("VenueFee") ? 0 : 1)
        : k === 'BankAccountNumber' ? /^\d{6,30}$/.test(value[k].trim()) : value[k].trim().length <= 600
    )) return res.status(400).json({ error: "Enter whole LKR amounts, a valid account number, and descriptions under 600 characters." });
    if (!exists)
      await sheets.batchUpdate({
        spreadsheetId,
        requestBody: { requests: [{ addSheet: { properties: { title } } }] },
      });
    const values = [[section, JSON.stringify(value), new Date().toISOString()]];
    if (!rows.length) values.unshift(["Section", "Value", "Saved"]);
    await sheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: "RAW",
      requestBody: { values },
    });
    return res.json({ ok: true });
  } catch {
    return res
      .status(500)
      .json({
        error:
          "Could not access website sections. Reload to check the saved version.",
      });
  }
};

