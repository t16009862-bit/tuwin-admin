const { fetchWorkbook, getSheetRows, SHEET_ID } = require('./_lib/sheet');
const { getSheetsClient, getTabId } = require('./_lib/sheetsClient');
const { requireAdmin } = require('./_lib/auth');

const SHEET_NAME = 'Articles';
const COLUMNS = ['category', 'source', 'date', 'title', 'description', 'link_text', 'url', 'image_url', 'article_slug'];

function rowToValues(body) {
  return COLUMNS.map((key) => (body[key] ?? '').toString());
}

module.exports = async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method === 'GET') {
      const workbook = await fetchWorkbook();
      const rows = getSheetRows(workbook, SHEET_NAME);
      return res.status(200).json(rows);
    }

    if (req.method === 'POST') {
      const sheets = getSheetsClient();
      await sheets.spreadsheets.values.append({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A:I`,
        // RAW stores every field exactly as given (plain text), instead of
        // letting Sheets try to auto-parse the date field, which round-trips
        // through the spreadsheet's locale and can shift it by a day.
        valueInputOption: 'RAW',
        requestBody: { values: [rowToValues(req.body)] },
      });
      let newsletter = 'skipped';
      if (req.body.emailSubscribers === true && process.env.NEWSLETTER_PUBLISH_SECRET) {
        newsletter = 'unconfirmed';
        try {
          const response = await fetch('https://tuwinh.com/api/newsletter', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${process.env.NEWSLETTER_PUBLISH_SECRET}`,
            },
            body: JSON.stringify({
              action: 'publish', title: req.body.title, description: req.body.description,
              slug: req.body.article_slug,
            }),
            signal: AbortSignal.timeout(7000),
          });
          if (response.ok) newsletter = 'queued';
        } catch {
          // Article is already saved. Report the email status separately.
        }
      } else if (req.body.emailSubscribers === true) {
        newsletter = 'unavailable';
      }
      return res.status(201).json({ ok: true, newsletter });
    }

    if (req.method === 'PUT') {
      const row = Number(req.query.row);
      if (!row || row < 2) return res.status(400).json({ error: 'Missing or invalid row' });

      const sheets = getSheetsClient();
      await sheets.spreadsheets.values.update({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!A${row}:I${row}`,
        // RAW stores every field exactly as given (plain text), instead of
        // letting Sheets try to auto-parse the date field, which round-trips
        // through the spreadsheet's locale and can shift it by a day.
        valueInputOption: 'RAW',
        requestBody: { values: [rowToValues(req.body)] },
      });
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      const row = Number(req.query.row);
      if (!row || row < 2) return res.status(400).json({ error: 'Missing or invalid row' });

      const sheets = getSheetsClient();
      const sheetId = await getTabId(SHEET_NAME);
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SHEET_ID,
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId,
                  dimension: 'ROWS',
                  startIndex: row - 1,
                  endIndex: row,
                },
              },
            },
          ],
        },
      });
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('articles handler error:', err);
    return res.status(500).json({ error: err.message || 'Internal error' });
  }
};
