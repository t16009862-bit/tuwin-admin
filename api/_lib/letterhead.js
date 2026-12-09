const crypto = require('crypto');
const original = require('./originalLetterhead.json');
const { requireAdmin } = require('./auth');
const { getSheetsClient, SHEET_ID: spreadsheetId } = require('./sheetsClient');
const title = 'EncryptedLetterheads';
const bytes = s => Buffer.from(s, 'base64');
const derive = (password,salt) => Buffer.from(crypto.hkdfSync('sha256',Buffer.from(password),salt,'owner-letterhead',32));

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  if (!requireAdmin(req,res)) return;
  if (req.method !== 'POST') return res.status(405).end();
  const {password,file} = req.body || {};
  try {
    const check = crypto.createDecipheriv('aes-256-gcm',derive(password,bytes(original.salt)),bytes(original.iv));
    check.setAuthTag(bytes(original.tag));
    check.update(bytes(original.data));
    check.final();
  } catch { return res.status(403).json({error:'Incorrect letterhead password.'}); }
  try {
    const pdf = bytes(file || '');
    if (pdf.length > 2097152 || !pdf.subarray(0,5).equals(Buffer.from('%PDF-')) || !pdf.subarray(-2048).includes('%%EOF'))
      return res.status(400).json({error:'Choose a complete PDF up to 2 MB.'});
    const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm',derive(password,salt),iv);
    const data = Buffer.concat([cipher.update(pdf),cipher.final()]);
    const payload = JSON.stringify(Object.fromEntries(Object.entries({salt,iv,data,tag:cipher.getAuthTag()}).map(([k,v])=>[k,v.toString('base64')])));
    const chunks = payload.match(/.{1,28000}/g).map(x=>'v'+x);
    const sheets = getSheetsClient().spreadsheets;
    const meta = await sheets.get({spreadsheetId,fields:'sheets.properties.title'});
    if (!meta.data.sheets.some(s=>s.properties.title===title))
      await sheets.batchUpdate({spreadsheetId,requestBody:{requests:[{addSheet:{properties:{title,gridProperties:{columnCount:110,rowCount:100}}}}]}});
    const saved = new Date().toISOString();
    await sheets.values.append({spreadsheetId,range:title+'!A:DF',valueInputOption:'RAW',requestBody:{values:[[saved,...chunks]]}});
    return res.json({saved});
  } catch {return res.status(500).json({error:'Could not confirm the upload. Check the download before retrying.'});}
};
