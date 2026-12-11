import {useEffect,useMemo,useState} from 'react';
import './App.css';
import {BuyerMessagesPage,SellerMessagesPage} from './features/messaging';
const API=import.meta.env.VITE_API_URL||'http://localhost:5000';
async function api(path,opts={}){const r=await fetch(`${API}${path}`,{...opts,headers:{...(opts.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(localStorage.getItem('rebuild_token')?{Authorization:`Bearer ${localStorage.getItem('rebuild_token')}`}:{}) ,...opts.headers}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Request failed');return d;}
export default function App(){
 const [user,setUser]=useState(null),[authMode,setAuthMode]=useState('login'),[auth,setAuth]=useState({name:'',email:'',password:'',role:'buyer',location:''}),[active,setActive]=useState('Overview'),[items,setItems]=useState([]),[orders,setOrders]=useState([]),[query,setQuery]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(false),[form,setForm]=useState({name:'',description:'',category:'Bricks',quantity:'',price:'',location:''}),[image,setImage]=useState(null),[assessment,setAssessment]=useState(null),[assessmentId,setAssessmentId]=useState(''),[assessmentListing,setAssessmentListing]=useState('');
 const role=user?.role;const nav=role==='seller'?['Overview','AI Assessment','My Listings','Inspection Requests','Messages','Orders','Profile']:['Overview','Marketplace','AI Reports','Orders','Inspections','Messages','Profile'];
 const notify=m=>{setNotice(m);setTimeout(()=>setNotice(''),3500)};
 const load=async()=>{if(!user)return;try{const [ls,os]=await Promise.all([api(`/api/listings${role==='seller'?'?mine=true':''}`),api('/api/orders')]);setItems(ls);setOrders(os);}catch(e){notify(e.message)}};
 useEffect(()=>{const t=localStorage.getItem('rebuild_token');if(t)api('/api/auth/me').then(setUser).catch(()=>localStorage.removeItem('rebuild_token'));},[]);
 useEffect(()=>{load();},[user]);
 const filtered=useMemo(()=>items.filter(x=>`${x.name} ${x.location} ${x.category}`.toLowerCase().includes(query.toLowerCase())),[items,query]);
 const submitAuth=async e=>{e.preventDefault();setLoading(true);try{const d=await api(`/api/auth/${authMode}`,{method:'POST',body:JSON.stringify(auth)});localStorage.setItem('rebuild_token',d.token);setUser(d.user);setActive('Overview');}catch(e){notify(e.message)}finally{setLoading(false)}};
 const logout=()=>{localStorage.removeItem('rebuild_token');setUser(null);setItems([]);setOrders([]);setActive('Overview');};
 const saveListing=async e=>{e.preventDefault();if(!assessment||!['fair','good'].includes(String(assessment.grade||'').toLowerCase()))return notify('Only Good or Fair assessed materials can be listed.');try{await api('/api/listings',{method:'POST',body:JSON.stringify({...form,assessmentId})});setForm({name:'',description:'',category:'Bricks',quantity:'',price:'',location:''});setAssessment(null);setAssessmentId('');setImage(null);await load();setActive('My Listings');notify('Eligible material published to the marketplace.');}catch(e){notify(e.message)}};
 const contact=async l=>{try{await api('/api/messaging/conversations',{method:'POST',body:JSON.stringify({listingId:l.id||l._id})});setActive('Messages');}catch(e){notify(e.message)}};
 const placeOrder=async l=>{try{await api('/api/orders',{method:'POST',body:JSON.stringify({listingId:l.id||l._id})});await load();notify('Enquiry/order request sent to the seller.');}catch(e){notify(e.message)}};
 const assess=async e=>{e?.preventDefault();if(!image)return notify('Choose an image first.');const fd=new FormData();fd.append('image',image);setLoading(true);setAssessment(null);setAssessmentId('');try{const d=await api('/api/assess',{method:'POST',body:fd});setAssessment(d.assessment);setAssessmentId(d.assessmentId);setForm(f=>({...f,name:f.name||d.assessment.material||image.name.replace(/\.[^.]+$/,''),category:f.category||'Other'}));notify('AI assessment completed.');}catch(e){notify(e.message)}finally{setLoading(false)}};
 if(!user)return <AuthScreen authMode={authMode} setAuthMode={setAuthMode} auth={auth} setAuth={setAuth} submitAuth={submitAuth} loading={loading} notice={notice} notify={notify}/>;
 return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">R</div><div><strong>ReBuild<span>AI</span></strong><small>REUSE. REBUILD. REIMAGINE.</small></div></div><div className="workspace-label">{role.toUpperCase()} WORKSPACE</div><nav>{nav.map(n=><button key={n} className={`nav-link ${active===n?'active':''}`} onClick={()=>setActive(n)}><span className="nav-icon">{({'Overview':'▦','Marketplace':'▤','My Listings':'▣','AI Assessment':'✧','AI Reports':'✧','Inspection Requests':'◷','Inspections':'◷','Messages':'✉','Orders':'⇄','Profile':'◉'})[n]}</span>{n}</button>)}</nav><div className="sidebar-bottom"><div className="user-mini"><div className="avatar">{user.name.slice(0,2).toUpperCase()}</div><div><b>{user.name}</b><small>{role} account</small></div><button className="more-btn" onClick={logout}>↪</button></div></div></aside>
 <main className="main-area"><header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><span>{user.name}</span><button className="btn-light" onClick={logout}>Sign out</button></div></header><div className="page-content">
 {active==='Overview'&&<><PageHeading title={`Welcome, ${user.name}`} subtitle={`Your ${role} workspace for circular construction materials.`} action={role==='seller'?<button className="btn-primary" onClick={()=>setActive('My Listings')}>Manage listings</button>:<button className="btn-primary" onClick={()=>setActive('Marketplace')}>Browse marketplace</button>}/><div className="stats-grid three"><Stat label={role==='seller'?'My listings':'Available materials'} value={items.length}/><Stat label="Orders & enquiries" value={orders.length}/><Stat label="Account type" value={role==='seller'?'Seller':'Buyer'}/></div><section className="panel table-panel"><h3>Getting started</h3><p>{role==='seller'?'Publish materials, respond to buyer messages and confirm inspection visits.':'Browse listings, contact sellers and arrange mutually agreed inspection visits.'}</p></section></>}
 {active==='Marketplace'&&role==='buyer'&&<><PageHeading title="Material marketplace" subtitle="Browse materials published by registered sellers."/><input className="search-input" placeholder="Search materials or location" value={query} onChange={e=>setQuery(e.target.value)}/><div className="material-grid">{filtered.map(l=><article className="material-card" key={l.id}><div className="material-visual"><span>♻️</span><label>{l.condition||'Not assessed'}</label></div><div className="material-card-body"><small>{l.category}</small><h3>{l.name}</h3><p>{l.description}</p><p>{l.location} · {l.sellerName}</p>{l.assessment&&<details><summary>View AI assessment report</summary><p><b>AI grade: {l.assessment.grade||l.condition}</b> · {l.assessment.material} · {l.assessment.visibleCondition}</p><p>{l.assessment.summary}</p><p>{l.assessment.reuseRecommendation}</p><small>Preliminary visual assessment only; physical inspection recommended.</small></details>}<div className="material-meta"><span>{l.quantity}</span><b>₹{Number(l.price).toLocaleString('en-IN')}</b></div><div className="card-bottom"><button className="btn-primary compact" onClick={()=>contact(l)}>Message seller</button><button className="btn-light" onClick={()=>placeOrder(l)}>Send enquiry</button></div></div></article>)}</div>{!filtered.length&&<p>No live listings found yet.</p>}</>}
 {active==='My Listings'&&role==='seller'&&<><PageHeading title="My material listings" subtitle="Only materials with a Good or Fair AI assessment can be published." action={<button className="btn-primary" onClick={()=>setActive('AI Assessment')}>Assess a material</button>}/><h3>Your published listings</h3><MaterialTable materials={items}/>{!items.length&&<p>You have no published materials yet. Start with an AI assessment.</p>}</>}
 {active==='AI Assessment'&&role==='seller'&&<><PageHeading title="AI material assessment" subtitle="Assess the visible condition, download a PDF report and list eligible materials."/><div className="panel listing-form"><label>Material image (JPG, PNG or WEBP, max 5 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{setImage(e.target.files?.[0]||null);setAssessment(null);setAssessmentId('');}}/></label><button type="button" className="btn-primary" disabled={loading} onClick={()=>assess()}>{loading?'Analysing…':'Assess with Gemini AI'}</button>{assessment&&<div className="result-content"><div className="assessment-result-head"><h2>{assessment.material}</h2><span className={`grade-pill grade-${String(assessment.grade||'poor').toLowerCase()}`}>{assessment.grade||'Poor'} condition</span></div><p><b>Visible condition:</b> {assessment.visibleCondition}</p><p><b>Visible defects:</b> {assessment.visibleDefects.join(', ')||'None identified'}</p><p><b>Reuse suggestion:</b> {assessment.reuseRecommendation}</p><p>{assessment.summary}</p><small>Preliminary visual assessment only. It is not a structural safety certificate. Physical inspection is recommended.</small><button type="button" className="btn-light" onClick={()=>downloadAssessmentPdf(assessment)}>Download AI assessment PDF</button>{['fair','good'].includes(String(assessment.grade||'').toLowerCase())?<form className="listing-form eligible-listing-form" onSubmit={saveListing}><h3>Good news! This material can be listed.</h3><p>Add the commercial details buyers will see in the Marketplace.</p><label>Material title<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Bricks','Wood','Metal','Concrete','Tiles','Doors & Windows','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Detailed description<textarea required rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe dimensions, age, usage history, visible wear, collection details and any other useful information."/></label><div className="form-row"><label>Quantity<input required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})} placeholder="e.g. 500 bricks / 2 tonnes"/></label><label>Price (₹)<input type="number" min="1" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="Enter asking price"/></label></div><label>Location<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="City / collection location"/></label><button className="btn-primary">Publish to Marketplace</button></form>:<div className="ineligible-notice"><b>This material cannot be listed yet.</b><p>Only materials graded <b>Fair</b> or <b>Good</b> can proceed to the listing form. This assessment is graded {assessment.grade||'Poor'}.</p></div>}</div>}</div></>}
 {(active==='Messages')&& (role==='buyer'?<BuyerMessagesPage/>:<SellerMessagesPage/>)}
 {(active==='Inspection Requests'||active==='Inspections')&&<InspectionPanel role={role}/>}
 {active==='Orders'&&<><PageHeading title="Orders & enquiries" subtitle="Persistent requests between registered buyers and sellers."/><div className="table-scroll"><table><thead><tr><th>Material</th><th>Buyer</th><th>Seller</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{orders.map(o=><tr key={o._id}><td>{o.listingTitle}</td><td>{o.buyerName}</td><td>{o.sellerName}</td><td>₹{o.amount}</td><td>{o.status}</td><td>{role==='seller'&&o.status==='Pending'?<><button onClick={()=>api(`/api/orders/${o._id}`,{method:'PATCH',body:JSON.stringify({status:'Accepted'})}).then(load)}>Accept</button> <button onClick={()=>api(`/api/orders/${o._id}`,{method:'PATCH',body:JSON.stringify({status:'Declined'})}).then(load)}>Decline</button></>:''}</td></tr>)}</tbody></table></div>{!orders.length&&<p>No orders or enquiries yet.</p>}</>}
 {active==='AI Reports'&&<><PageHeading title="AI material reports" subtitle="Reports shared by sellers for materials in the marketplace."/><div className="material-grid">{items.filter(x=>x.assessment).map(x=><article className="panel" key={x.id}><h3>{x.name}</h3><p>{x.description}</p><p><b>{x.assessment.grade||x.condition}</b> · {x.assessment.material} · {x.assessment.visibleCondition}</p><p>{x.assessment.summary}</p><p>{x.assessment.reuseRecommendation}</p><small>Preliminary visual assessment only; physical inspection recommended.</small></article>)}</div>{!items.some(x=>x.assessment)&&<p>No AI reports have been shared on available listings yet.</p>}</>}
 {active==='Profile'&&<><PageHeading title="Your profile" subtitle="Registered account details."/><section className="panel profile-panel"><h2>{user.name}</h2><p>{user.email}</p><p>{role.toUpperCase()} · {user.location||'Location not provided'}</p></section></>}
 </div></main>{notice&&<div className="toast">{notice}</div>}</div>;
}
function AuthScreen({authMode,setAuthMode,auth,setAuth,submitAuth,loading,notice,notify}){
 const [identityDocument,setIdentityDocument]=useState(null);
 const [gstDocument,setGstDocument]=useState(null);
 const [businessName,setBusinessName]=useState('');
 const [businessType,setBusinessType]=useState('Individual / Sole proprietor');
 const [verifyGst,setVerifyGst]=useState(false);
 const isFormalEntity=['Partnership','LLP','Private Limited Company'].includes(businessType);
 const handleSubmit=async e=>{
  e.preventDefault();
  if(authMode==='register'&&auth.role==='seller'){
   if(!identityDocument)return notify('Upload your identity proof to continue.');
   if(verifyGst&&!gstDocument)return notify('Upload your GST certificate or turn off GST verification.');
   const fd=new FormData();
   Object.entries(auth).forEach(([k,v])=>fd.append(k,v));
   fd.append('businessName',businessName.trim());
   fd.append('businessType',businessType);
   fd.append('verifyGst',String(verifyGst));
   fd.append('identityDocument',identityDocument);
   if(verifyGst&&gstDocument)fd.append('gstDocument',gstDocument);
   try{
    const d=await api('/api/auth/seller-kyc/apply',{method:'POST',body:fd});
    notify(`${d.message} Please sign in to continue.`);
    setAuthMode('login');
    setAuth({...auth,password:''});
   }catch(err){notify(err.message);}
   return;
  }
  submitAuth(e);
 };
 return <div className="auth-screen"><form className="auth-card" onSubmit={handleSubmit}>
  <div className="brand auth-brand"><div className="brand-mark">R</div><div><strong>ReBuild<span>AI</span></strong><small>REUSE. REBUILD. REIMAGINE.</small></div></div>
  <h1>{authMode==='login'?'Welcome back':'Create your account'}</h1><p>{authMode==='login'?'Sign in to your buyer or AI-screened seller workspace.':'Register as a buyer or complete AI screening to create a seller account.'}</p>
  {authMode==='register'&&<><label>Full name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/></label><label>Account type<select value={auth.role} onChange={e=>{setAuth({...auth,role:e.target.value});setIdentityDocument(null);setGstDocument(null);}}><option value="buyer">Buyer</option><option value="seller">Seller</option></select></label><label>Location<input value={auth.location} onChange={e=>setAuth({...auth,location:e.target.value})} placeholder="City, State"/></label>
  {auth.role==='seller'&&<div className="kyc-box"><h3>AI seller document screening</h3><p>Gemini AI screens your identity document. GST document screening is available only if you select Partnership, LLP or Private Limited Company. AI visual screening does not confirm government records.</p>
   <label>Business / trading name <small>(Optional)</small><input value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="Enter only if you have a business or trading name"/></label>
   <label>Business type<select value={businessType} onChange={e=>{const next=e.target.value;setBusinessType(next);if(!['Partnership','LLP','Private Limited Company'].includes(next)){setVerifyGst(false);setGstDocument(null);}}}><option>Individual / Sole proprietor</option><option>Partnership</option><option value="LLP">LLP (Limited Liability Partnership)</option><option value="Private Limited Company">Private Limited Company</option><option>Other</option></select></label>
   <label>Identity proof (PAN / government ID)<input required type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>setIdentityDocument(e.target.files?.[0]||null)}/><small>PDF, JPG or PNG · maximum 5 MB</small></label>
   {isFormalEntity&&<div className="gst-verification-option"><label className="checkbox-label"><input type="checkbox" checked={verifyGst} onChange={e=>{setVerifyGst(e.target.checked);if(!e.target.checked)setGstDocument(null);}}/> I want to verify my GST registration (optional)</label>{verifyGst&&<label>GST registration certificate<input required type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>setGstDocument(e.target.files?.[0]||null)}/><small>PDF, JPG or PNG · maximum 5 MB</small></label>}</div>}
   <small><b>Note:</b> Business / trading name is optional. GST verification is an optional extra shown only for Partnership, LLP and Private Limited Company. Individual / Sole proprietor and Other account types will not be asked for GST proof. AI checks document appearance and visible details only; it cannot verify PAN, GST or identity against official government databases.</small>
  </div>}
  </>}
  <label>Email<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label><label>Password<input type="password" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label>
  <button className="btn-primary full-btn" disabled={loading}>{loading?'Please wait…':authMode==='login'?'Sign in':auth.role==='seller'?'Verify documents & create seller account':'Create buyer account'}</button>
  <p className="auth-switch">{authMode==='login'?"New to ReBuild AI?":"Already have an account?"} <button type="button" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Create account':'Sign in'}</button></p>
  {notice&&<p className="auth-error">{notice}</p>}
 </form></div>;
}

function downloadAssessmentPdf(a){
 const lines=[
  'ReBuild AI - Material Assessment Report','',
  `Material: ${a.material||'Not identified'}`,
  `Condition grade: ${a.grade||'Not available'}`,
  `Visible condition: ${a.visibleCondition||'Not available'}`,
  `Visible defects: ${(a.visibleDefects||[]).join(', ')||'None identified'}`,'',
  'Reuse recommendation:',a.reuseRecommendation||'Physical inspection recommended.','',
  'Summary:',a.summary||'Preliminary visual assessment only.','',
  `Assessment date: ${a.assessedAt?new Date(a.assessedAt).toLocaleString() : new Date().toLocaleString()}`,'',
  'Important: This is an AI-assisted visual screening report only. It is not a structural',
  'engineering report, safety certificate or guarantee of material performance. Hidden',
  'defects cannot be identified from an image. Arrange an in-person inspection before reuse.'
 ];
 const safe=t=>String(t).normalize('NFKD').replace(/[^\x20-\x7E]/g,' ').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const wrapped=lines.flatMap(line=>{if(!line)return [''];const out=[];for(let i=0;i<line.length;i+=88)out.push(line.slice(i,i+88));return out;});
 let stream='BT\n/F1 17 Tf\n50 790 Td\n('+safe(wrapped[0])+') Tj\n/F1 10 Tf\n';
 for(const line of wrapped.slice(1))stream+='0 -19 Td\n('+safe(line)+') Tj\n';
 stream+='ET';
 const objects=[
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`
 ];
 let pdf='%PDF-1.4\n',offsets=[0];
 for(let i=0;i<objects.length;i++){offsets.push(new TextEncoder().encode(pdf).length);pdf+=`${i+1} 0 obj\n${objects[i]}\nendobj\n`;}
 const xref=new TextEncoder().encode(pdf).length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
 for(const off of offsets.slice(1))pdf+=`${String(off).padStart(10,'0')} 00000 n \n`;
 pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
 const blob=new Blob([pdf],{type:'application/pdf'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`ReBuildAI-${String(a.material||'Material').replace(/[^a-z0-9]+/gi,'-')}-Assessment.pdf`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function PageHeading({title,subtitle,action}){return <div className="page-heading"><div><div className="eyebrow">REBUILD AI WORKSPACE</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>}
function Stat({label,value}){return <div className="stat-card"><span>{label}</span><strong>{value}</strong></div>}
function MaterialTable({materials}){return <div className="table-scroll"><table><thead><tr><th>Material</th><th>Category</th><th>Quantity</th><th>Price</th><th>Status</th></tr></thead><tbody>{materials.map(m=><tr key={m.id||m._id}><td>{m.name}</td><td>{m.category}</td><td>{m.quantity}</td><td>₹{m.price}</td><td>{m.status}</td></tr>)}</tbody></table></div>}
function InspectionPanel({role}){
 const [rows,setRows]=useState([]),[err,setErr]=useState(''),[busy,setBusy]=useState('');
 const refresh=async()=>{try{setRows(await api('/api/messaging/inspections'));setErr('');}catch(e){setErr(e.message);}};
 useEffect(()=>{refresh();const timer=setInterval(refresh,4000);return()=>clearInterval(timer);},[]);
 const act=async(id,action,extra={})=>{setBusy(id);setErr('');try{await api(`/api/messaging/inspections/${id}/${action==='confirm'?'confirm':'respond'}`,{method:'PATCH',body:JSON.stringify(action==='confirm'?{}:{action,...extra})});await refresh();}catch(e){setErr(e.message);}finally{setBusy('');}};
 const prettyDate=value=>value?new Date(`${value}T00:00:00`).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}):'Not set';
 const prettyTime=value=>{if(!value)return 'Not set';const [h,m]=value.split(':').map(Number);return new Date(2000,0,1,h,m).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});};
 return <><PageHeading title={role==='seller'?'Inspection requests':'My inspections'} subtitle="Appointments are confirmed only after both parties agree." action={<button className="btn-light" onClick={refresh}>Refresh</button>}/>{err&&<p className="auth-error">{err}</p>}
 {rows.map(i=><section className="panel" key={i.id} style={{marginBottom:16}}><h3>{i.listingTitle}</h3><p>Status: <b>{i.status==='proposed'?'Waiting for your approval':i.status}</b></p><p>Originally requested: {prettyDate(i.date)} at {prettyTime(i.time)} · Visitors: {i.visitors}</p>
 {i.status==='proposed'&&<div style={{padding:14,margin:'12px 0',borderRadius:10,background:'#eef4ff',border:'1px solid #cbdafa'}}><h4 style={{margin:'0 0 8px'}}>Seller proposed a new inspection time</h4><p style={{margin:'4px 0'}}><b>New date:</b> {prettyDate(i.proposedDate)}</p><p style={{margin:'4px 0'}}><b>New time:</b> {prettyTime(i.proposedTime)}</p>{i.sellerNote&&<p style={{margin:'8px 0 0'}}><b>Seller's note:</b> {i.sellerNote}</p>}{role==='buyer'&&<button className="btn-primary" disabled={busy===i.id} onClick={()=>act(i.id,'confirm')}>{busy===i.id?'Saving…':'Approve proposed date and time'}</button>}</div>}
 {i.preferredSlots?.length>1&&<p>Other buyer preferences: {i.preferredSlots.slice(1).map(s=>`${prettyDate(s.date)} ${prettyTime(s.time)}`).join(' · ')}</p>}
 {i.status==='pending'&&role==='seller'&&<><button className="btn-primary" disabled={busy===i.id} onClick={()=>act(i.id,'accept')}>Accept requested time</button> <button className="btn-light" disabled={busy===i.id} onClick={()=>{const d=prompt('Alternative date (YYYY-MM-DD)');if(!d)return;const t=prompt('Alternative time (HH:MM, 24-hour format)');if(t)act(i.id,'propose',{date:d,time:t});}}>Propose another time</button> <button className="btn-light" disabled={busy===i.id} onClick={()=>act(i.id,'decline')}>Decline</button></>}
 {i.status==='confirmed'&&<p><b>Confirmed appointment:</b> {prettyDate(i.date)} at {prettyTime(i.time)}</p>}
 {i.status==='declined'&&<p>The inspection request was declined.</p>}
 </section>)}{!rows.length&&<p>No inspection requests yet. Start a conversation with a seller to request a visit.</p>}</>;
}
