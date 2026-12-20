const { fetchWorkbook, getSheetRows, SHEET_ID } = require('./sheet');
const { getSheetsClient } = require('./sheetsClient');
const { requireAdmin } = require('./auth');
const { deleteByUrl } = require('./cloudinary');

const SHEET_NAME = 'Bio';


function isAllowedPdfUrl(url) {
  return /^https:\/\/res\.cloudinary\.com\//i.test(url) && /\.pdf(?:$|\?)/i.test(url);
}

async function pressKitHandler(req, res) {
  if (!requireAdmin(req, res)) return;

  const proposal = req.query.proposal === '1';
  const URL_HEADER = proposal ? 'Sponsorship Proposal URL' : 'Press Kit URL';
  const UPDATED_HEADER = proposal ? 'Sponsorship Proposal Updated' : 'Press Kit Updated';
  try {
    const workbook = await fetchWorkbook();
    const row = getSheetRows(workbook, SHEET_NAME)[0] || {};

    if (req.method === 'GET') {
      return res.status(200).json({
        url: String(row[URL_HEADER] || '').trim(),
        updatedAt: String(row[UPDATED_HEADER] || '').trim(),
      });
    }

    if (req.method === 'PUT') {
      const url = String(req.body?.url || '').trim();
      if (!isAllowedPdfUrl(url)) {
        return res.status(400).json({ error: 'Upload a PDF to Cloudinary before saving.' });
      }

      if (proposal) {
        const sheet = workbook.Sheets[SHEET_NAME];
        if (!url.startsWith('https://res.cloudinary.com/wi6dhwga/')) return res.status(400).json({ error: 'Use the website upload account.' });
        if (['I','J'].some((col,i) => {
          const header = sheet[col+'1']?.v;
          return header !== [URL_HEADER,UPDATED_HEADER][i] && (header || sheet[col+'2']?.v);
        })) return res.status(409).json({ error: 'Proposal columns are already in use.' });
      }
      const oldUrl = String(row[URL_HEADER] || '').trim();
      const updatedAt = new Date().toISOString();
      const sheets = getSheetsClient();

      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: SHEET_ID,
        requestBody: {
          valueInputOption: 'RAW',
          data: [
            { range: `${SHEET_NAME}!${proposal ? "I1:J1" : "G1:H1"}`, values: [[URL_HEADER, UPDATED_HEADER]] },
            { range: `${SHEET_NAME}!${proposal ? "I2:J2" : "G2:H2"}`, values: [[url, updatedAt]] },
          ],
        },
      });

      if (!proposal && oldUrl && oldUrl !== row["Sponsorship Proposal URL"] && oldUrl !== url && /^https:\/\/res\.cloudinary\.com\//i.test(oldUrl)) {
        deleteByUrl(oldUrl).catch((err) => console.warn('Could not delete previous press kit:', err.message));
      }

      return res.status(200).json({ ok: true, url, updatedAt });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('press kit handler error:', err);
    return res.status(500).json({ error: err.message || 'Internal error' });
  }
}

module.exports = { pressKitHandler };
