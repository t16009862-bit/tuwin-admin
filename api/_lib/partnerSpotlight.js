const { getSheetRows, SHEET_ID } = require('./sheet');

const TAB = 'Partner Spotlight';
const RANGE = `'${TAB}'!A:D`;
const HEADERS = ['Date', 'Partner', 'Caption', 'Website'];

async function handleSpotlight(req, res, sheets, workbook) {
  if (req.method === 'GET') {
    return res.status(200).json(getSheetRows(workbook, TAB).sort((a, b) => String(b.Date).localeCompare(String(a.Date))));
  }
  if (!['PUT', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });

  const { date = '', partner = '', caption = '', website = '' } = req.body || {};
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    return res.status(400).json({ error: 'Choose a valid start date.' });
  }

  if (req.method === 'PUT') {
    const active = getSheetRows(workbook, 'Sponsors').some((row) =>
      row.Name === partner && row.Image_Url && String(row.Status).trim().toLowerCase() === 'current');
    if (!active || typeof caption !== 'string' || caption.length > 240 || typeof website !== 'string' || website.length > 2048) {
      return res.status(400).json({ error: 'Choose an active partner and keep the caption under 240 characters.' });
    }
    try {
      const url = new URL(website);
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
    } catch {
      return res.status(400).json({ error: 'Enter the partner’s full HTTPS website address.' });
    }
  }

  if (!workbook.Sheets[TAB]) {
    if (req.method === 'DELETE') return res.status(200).json({ ok: true });
    try {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SHEET_ID,
        requestBody: { requests: [{ addSheet: { properties: { title: TAB } } }] },
      });
    } catch (error) {
      const meta = await sheets.spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties.title' });
      if (!meta.data.sheets?.some((sheet) => sheet.properties.title === TAB)) throw error;
    }
  }

  const current = await sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: RANGE });
  const rows = current.data.values || [];
  if (!rows.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID, range: `'${TAB}'!A1:D1`, valueInputOption: 'RAW', requestBody: { values: [HEADERS] },
    });
  }
  const index = rows.findIndex((row, i) => i > 0 && row[0] === date);
  if (req.method === 'DELETE') {
    if (index !== -1) await sheets.spreadsheets.values.clear({ spreadsheetId: SHEET_ID, range: `'${TAB}'!A${index + 1}:D${index + 1}` });
    return res.status(200).json({ ok: true });
  }

  const values = [[date, partner, caption.trim(), website.trim()]];
  if (index === -1) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID, range: RANGE, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values },
    });
  } else {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID, range: `'${TAB}'!A${index + 1}:D${index + 1}`, valueInputOption: 'RAW', requestBody: { values },
    });
  }
  return res.status(200).json({ ok: true });
}

module.exports = { handleSpotlight };
