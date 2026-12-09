import {useState} from 'react';
import {replaceLetterhead} from '../api/client';

export default function Letterhead(){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function save(event){
    event.preventDefault();
    const form=event.currentTarget;
    const file=form.elements.pdf.files[0];
    if(!file || file.size>2097152){setMessage('Choose a PDF up to 2 MB.');return;}
    setBusy(true);
    setMessage('Saving encrypted PDF…');
    try {
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=()=>reject(new Error('Cannot read this file.'));
        reader.readAsDataURL(file);
      });
      const result=await replaceLetterhead(data,form.elements.password.value);
      if(!result.saved)throw new Error('Upload could not be confirmed.');
      form.reset();
      setMessage('Saved. Allow a moment for the website to refresh, then check the download below.');
    } catch(error){setMessage(error.message);}
    finally {setBusy(false);}
  }
  return <section style={{maxWidth:520}}>
    <h1>Official letterhead</h1>
    <p>Replace the blank template. The download link and password stay the same. Previous encrypted versions are retained.</p>
    <form onSubmit={save}>
      <fieldset disabled={busy} style={{display:'grid',gap:16,padding:20}}>
        <label>New blank PDF (up to 2 MB)<input style={{display:'block',marginTop:8}} type="file" name="pdf" accept="application/pdf,.pdf" required /></label>
        <label>Letterhead download password<input style={{display:'block',padding:10,width:'100%'}} type="password" name="password" autoComplete="off" required /></label>
        <button style={{padding:12,background:'#116452',color:'white'}} type="submit">Replace letterhead</button>
      </fieldset>
    </form>
    <p role="status">{message}</p>
    <a href="https://tuwin-portfolio.vercel.app/letterhead" target="_blank" rel="noopener noreferrer">Download current letterhead ↗</a>
  </section>;
}
