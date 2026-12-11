import { useMemo, useState } from 'react'
import './App.css'
import { BuyerMessagesPage } from './features/messaging'
import { SellerMessagesPage } from './features/messaging'

const initialMaterials = [
  { id: 1, name: 'Reclaimed Red Bricks', category: 'Bricks', condition: 'Good', quantity: '2,500 pieces', price: 6, location: 'Whitefield, Bengaluru', seller: 'GreenBuild Traders', image: '🧱', score: 91, status: 'Available' },
  { id: 2, name: 'Salvaged Teak Wood', category: 'Wood', condition: 'Very good', quantity: '180 sq.ft', price: 850, location: 'Indiranagar, Bengaluru', seller: 'Urban Salvage Co.', image: '🪵', score: 88, status: 'Available' },
  { id: 3, name: 'Steel Reinforcement Bars', category: 'Metal', condition: 'Fair', quantity: '450 kg', price: 48, location: 'Electronic City, Bengaluru', seller: 'BuildCycle', image: '🔩', score: 73, status: 'Available' },
  { id: 4, name: 'Concrete Aggregate', category: 'Concrete', condition: 'Good', quantity: '3 tonnes', price: 1200, location: 'Hebbal, Bengaluru', seller: 'ReUse Materials', image: '🪨', score: 84, status: 'Available' },
]
const nav = [
  ['Overview', '▦'], ['Marketplace', '▤'], ['My Listings', '▣'], ['AI Assessment', '✧'], ['Nearby Materials', '⌖'], ['Orders', '⇄'], ['Profile', '◉']
]
const money = n => `₹${Number(n).toLocaleString('en-IN')}`

function App() {
  const [role, setRole] = useState('Seller')
  const [active, setActive] = useState('Overview')
  const [materials, setMaterials] = useState(initialMaterials)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [showAdd, setShowAdd] = useState(false)
  const [newItem, setNewItem] = useState({ name: '', category: 'Bricks', quantity: '', price: '', location: 'Bengaluru' })
  const [image, setImage] = useState(null) // preview URL
  const [imageFile, setImageFile] = useState(null) // original file sent to backend
  const [assessment, setAssessment] = useState(null)
  const [assessmentLoading, setAssessmentLoading] = useState(false)
  const [notice, setNotice] = useState('')

  const filtered = useMemo(() => materials.filter(m =>
    (m.name.toLowerCase().includes(query.toLowerCase()) || m.location.toLowerCase().includes(query.toLowerCase())) &&
    (category === 'All' || m.category === category)
  ), [materials, query, category])

  const notify = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }
  const addListing = e => {
    e.preventDefault()
    if (!newItem.name.trim() || !newItem.quantity.trim() || !newItem.price) return
    setMaterials(prev => [{ ...newItem, id: Date.now(), condition: 'Pending assessment', seller: 'You', image: '📦', score: null, status: 'Draft' }, ...prev])
    setNewItem({ name: '', category: 'Bricks', quantity: '', price: '', location: 'Bengaluru' })
    setShowAdd(false)
    setActive('My Listings')
    notify('Your material listing was added as a draft.')
  }
  const runAssessment = async () => {
    if (!imageFile) {
      notify('Upload a material image first.')
      return
    }

    setAssessmentLoading(true)
    setAssessment(null)

    try {
      const formData = new FormData()
      formData.append('image', imageFile)

      const response = await fetch('http://localhost:5000/api/assess', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'AI assessment failed.')
      }

      setAssessment(data.assessment)
    } catch (error) {
      console.error('AI assessment error:', error)
      notify(error.message || 'Could not connect to the AI server.')
    } finally {
      setAssessmentLoading(false)
    }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">R</div><div><strong>ReBuild<span>AI</span></strong><small>REUSE. REBUILD. REIMAGINE.</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
  {nav.map(([name, icon]) => (
    <button
      key={name}
      className={`nav-link ${active === name ? 'active' : ''}`}
      onClick={() => setActive(name)}
    >
      <span className="nav-icon">{icon}</span>
      {name}
      {name === 'Orders' && <i className="nav-count">3</i>}
    </button>
  ))}

  {(role === 'Buyer' || role === 'Seller') && (
    <button
      className={`nav-link ${active === 'Messages' ? 'active' : ''}`}
      onClick={() => setActive('Messages')}
    >
      <span className="nav-icon">✉</span>
      Messages
    </button>
  )}
</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">✦</div><b>Building a circular future</b><p>Give construction materials a second life.</p><button onClick={() => notify('Help centre will be connected soon.')}>Explore guide ↗</button></div><div className="user-mini"><div className="avatar">{role === 'Seller' ? 'ST' : 'BY'}</div><div><b>{role === 'Seller' ? 'Sample Seller' : 'Sample Buyer'}</b><small>{role} account</small></div><button className="more-btn" onClick={() => setActive('Profile')}>•••</button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><label className="role-switch">View as <select value={role} onChange={e => {setRole(e.target.value); setActive('Overview')}}><option>Seller</option><option>Buyer</option></select></label><button className="icon-btn" onClick={() => notify('You are all caught up!')} aria-label="Notifications">♧<i /></button><div className="avatar small-avatar">{role === 'Seller' ? 'ST' : 'BY'}</div></div></header>
      <div className="page-content">
        {active === 'Overview' && <Overview role={role} materials={materials} onNavigate={setActive} onAdd={() => setShowAdd(true)} />}
        {active === 'Marketplace' && <Marketplace materials={filtered} query={query} setQuery={setQuery} category={category} setCategory={setCategory} onBuy={() => notify('Order request saved (demo).')} />}
        {active === 'My Listings' && <Listings materials={materials.filter(m => m.seller === 'You' || role === 'Seller')} onAdd={() => setShowAdd(true)} />}
        {active === 'AI Assessment' && <Assessment image={image} setImage={setImage} setImageFile={setImageFile} result={assessment} onRun={runAssessment} loading={assessmentLoading} />}
        {active === 'Nearby Materials' && <Nearby materials={materials} onBrowse={() => setActive('Marketplace')} />}
        {active === 'Orders' && <Orders />}
        {active === 'Profile' && <Profile role={role} notify={notify} />}
        {active === 'Messages' && role === 'Buyer' && <BuyerMessagesPage />}
        {active === 'Messages' && role === 'Seller' && <SellerMessagesPage />}
      </div>
    </main>
    {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><form className="modal" onSubmit={addListing} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">SELL MATERIALS</span><h2>Add a material listing</h2></div><button type="button" className="close-btn" onClick={() => setShowAdd(false)}>×</button></div><label>Material name<input required value={newItem.name} onChange={e => setNewItem({...newItem, name:e.target.value})} placeholder="e.g. Reclaimed bricks" /></label><div className="form-row"><label>Category<select value={newItem.category} onChange={e => setNewItem({...newItem, category:e.target.value})}><option>Bricks</option><option>Wood</option><option>Metal</option><option>Concrete</option><option>Tiles</option><option>Doors & Windows</option></select></label><label>Quantity<input required value={newItem.quantity} onChange={e => setNewItem({...newItem, quantity:e.target.value})} placeholder="e.g. 500 pieces" /></label></div><div className="form-row"><label>Price (₹)<input required type="number" min="1" value={newItem.price} onChange={e => setNewItem({...newItem, price:e.target.value})} placeholder="Enter price" /></label><label>Location<input value={newItem.location} onChange={e => setNewItem({...newItem, location:e.target.value})} /></label></div><div className="modal-actions"><button type="button" className="btn-light" onClick={() => setShowAdd(false)}>Cancel</button><button className="btn-primary">Save listing</button></div></form></div>}
    {notice && <div className="toast">✓ {notice}</div>}
  </div>
}

function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div> }
function Overview({ role, materials, onNavigate, onAdd }) {
  const isSeller = role === 'Seller'
  return <>
    <PageHeading eyebrow="YOUR WORKSPACE" title={`Good evening, ${isSeller ? 'Seller' : 'Buyer'} 👋`} subtitle="Here’s what’s happening with your circular materials marketplace today." action={<button className="btn-primary" onClick={isSeller ? onAdd : () => onNavigate('Marketplace')}>{isSeller ? '+ Add material' : 'Browse materials'}</button>} />
    <section className="welcome-banner"><div><span className="banner-tag">♻ CIRCULAR CONSTRUCTION</span><h2>Build sustainably.<br/>Waste less. Reuse more.</h2><p>Connect reusable construction materials with the people who need them.</p><button className="banner-btn" onClick={() => onNavigate(isSeller ? 'AI Assessment' : 'Marketplace')}>{isSeller ? 'Assess material' : 'Explore marketplace'} <span>→</span></button></div><div className="banner-art"><div className="art-circle">♻</div><div className="art-stat"><b>70%</b><small>less material waste*</small></div><div className="art-leaf">✳</div></div></section>
    <div className="section-title"><div><h2>Overview</h2><p>Key metrics from your activity</p></div><span className="period-pill">Last 30 days⌄</span></div>
    <div className="stats-grid">
      <Stat icon="▣" label={isSeller ? 'Active listings' : 'Available materials'} value={isSeller ? '12' : materials.length} change="+2 this week" tone="green"/>
      <Stat icon="⇄" label={isSeller ? 'Total enquiries' : 'Orders placed'} value={isSeller ? '28' : '08'} change="+12.5% this month" tone="blue"/>
      <Stat icon="₹" label={isSeller ? 'Potential revenue' : 'Estimated savings'} value={isSeller ? '₹48,500' : '₹12,800'} change="+8.2% this month" tone="orange"/>
      <Stat icon="✧" label="AI assessments" value="36" change="94% processed" tone="purple"/>
    </div>
    <div className="content-grid"><section className="panel activity-panel"><div className="panel-head"><div><h3>Marketplace activity</h3><p>Material enquiries over the week</p></div><button className="text-btn" onClick={() => onNavigate('Orders')}>View details →</button></div><div className="chart"><div className="y-labels"><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div><div className="chart-main"><div className="grid-lines"><i/><i/><i/><i/><i/></div><div className="bars">{[18,28,23,38,30,46,36].map((v,i)=><div className="bar-wrap" key={i}><div className="bar" style={{height:`${v*2}%`}}/><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</small></div>)}</div></div></div></section><section className="panel"><div className="panel-head"><div><h3>Quick actions</h3><p>Get things done faster</p></div></div><div className="quick-actions"><button onClick={onAdd}><span className="quick-icon green-bg">＋</span><span><b>Add a listing</b><small>List reusable materials</small></span><i>→</i></button><button onClick={() => onNavigate('AI Assessment')}><span className="quick-icon purple-bg">✧</span><span><b>AI quality check</b><small>Assess material condition</small></span><i>→</i></button><button onClick={() => onNavigate('Nearby Materials')}><span className="quick-icon orange-bg">⌖</span><span><b>Find nearby</b><small>Discover local materials</small></span><i>→</i></button></div></section></div>
    <section className="panel table-panel"><div className="panel-head"><div><h3>{isSeller ? 'Recent listings' : 'Recommended materials'}</h3><p>{isSeller ? 'Your latest material activity' : 'Materials you may be interested in'}</p></div><button className="text-btn" onClick={() => onNavigate(isSeller ? 'My Listings' : 'Marketplace')}>View all →</button></div><MaterialTable materials={materials.slice(0,3)}/></section>
    <p className="footnote">*Illustrative sustainability metric for the demo interface; replace with verified project data before presenting as a measured impact.</p>
  </>
}
function Stat({icon,label,value,change,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}-bg`}>{icon}</div><span>{label}</span><strong>{value}</strong><small className="positive">↗ {change}</small></div> }
function MaterialTable({materials}) { return <div className="table-scroll"><table><thead><tr><th>MATERIAL</th><th>CONDITION</th><th>QUANTITY</th><th>PRICE</th><th>STATUS</th></tr></thead><tbody>{materials.map(m=><tr key={m.id}><td><div className="material-cell"><span className="material-emoji">{m.image}</span><span><b>{m.name}</b><small>{m.location}</small></span></div></td><td><span className="condition">{m.condition}</span></td><td>{m.quantity}</td><td><b>{money(m.price)}</b></td><td><span className={`status ${m.status==='Draft'?'pending':''}`}>{m.status}</span></td></tr>)}</tbody></table></div> }
function Marketplace({materials,query,setQuery,category,setCategory,onBuy}) { return <><PageHeading eyebrow="DISCOVER & REUSE" title="Material marketplace" subtitle="Find quality-checked materials and give them a second life."/><div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="⌕  Search materials or location..."/><select value={category} onChange={e=>setCategory(e.target.value)}>{['All','Bricks','Wood','Metal','Concrete'].map(c=><option>{c}</option>)}</select><span>{materials.length} materials found</span></div><div className="material-grid">{materials.map(m=><article className="material-card" key={m.id}><div className="material-visual"><span>{m.image}</span><label>{m.condition}</label></div><div className="material-card-body"><small className="category-label">{m.category}</small><h3>{m.name}</h3><p>⌖ {m.location}</p><div className="material-meta"><span>{m.quantity}</span><b>{money(m.price)} <small>/ unit*</small></b></div><div className="card-bottom"><span className="ai-score">✧ AI score: {m.score ?? 'Pending'}</span><button className="btn-primary compact" onClick={onBuy}>Enquire</button></div></div></article>)}</div>{materials.length===0&&<div className="empty-state">No materials match your search.</div>}<p className="footnote">*Prices and units are sample data for the prototype.</p></> }
function Listings({materials,onAdd}) { return <><PageHeading eyebrow="SELLER CENTRE" title="My material listings" subtitle="Manage your reusable construction and demolition materials." action={<button className="btn-primary" onClick={onAdd}>+ Add material</button>}/><div className="stats-grid three"><Stat icon="▣" label="Total listings" value={materials.length} change="Across categories" tone="green"/><Stat icon="◷" label="Pending review" value="2" change="Needs attention" tone="orange"/><Stat icon="✓" label="Published" value="10" change="Visible to buyers" tone="blue"/></div><section className="panel table-panel"><div className="panel-head"><div><h3>All listings</h3><p>Manage your inventory</p></div></div><MaterialTable materials={materials}/></section></> }
function Assessment({ image, setImage, setImageFile, result, onRun, loading }) {
  const handleImageChange = event => {
    const file = event.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a JPG, PNG or WEBP image.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Please select an image under 5 MB.')
      event.target.value = ''
      return
    }

    setImageFile(file)
    setImage(URL.createObjectURL(file))
  }

  return <>
    <PageHeading
      eyebrow="INTELLIGENT QUALITY CHECK"
      title="AI material assessment"
      subtitle="Upload a clear material image to identify it and assess its visible condition."
    />
    <div className="assessment-layout">
      <section className="panel upload-panel">
        <div className="panel-head">
          <div>
            <h3>Upload material image</h3>
            <p>Use a well-lit image with the material clearly visible.</p>
          </div>
          <span className="step-tag">STEP 01</span>
        </div>

        <label className="upload-zone">
          {image ? (
            <img src={image} alt="Uploaded material preview" />
          ) : (
            <>
              <div className="upload-symbol">↑</div>
              <b>Drop your image here or browse</b>
              <small>PNG, JPG or WEBP · Maximum 5 MB</small>
            </>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageChange}
          />
        </label>

        <div className="assessment-tips">
          <b>For best results</b>
          <span>✓ Capture the full material surface</span>
          <span>✓ Avoid blurry or dark photographs</span>
          <span>✓ Include visible cracks or damage</span>
        </div>

        <button
          className="btn-primary full-btn"
          onClick={onRun}
          disabled={loading || !image}
        >
          {loading ? 'Analysing image...' : '✧ Assess material quality'}
        </button>
      </section>

      <section className="panel result-panel">
        <div className="panel-head">
          <div>
            <h3>Assessment result</h3>
            <p>AI-generated preliminary visual assessment</p>
          </div>
          <span className="step-tag">STEP 02</span>
        </div>

        {loading ? (
          <div className="result-empty">
            <div>✧</div>
            <b>Analysing your material image...</b>
            <p>Please wait while the AI reviews the visible material and condition.</p>
          </div>
        ) : result ? (
          <div className="result-content">
            <h2>{result.material || 'Material not confidently identified'}</h2>
            <div className="score-line">
              <span>Visible condition</span>
              <b>{result.visibleCondition || 'Uncertain'}</b>
            </div>

            <div className="result-note">
              <b>Visible defects</b>
              <p>{Array.isArray(result.visibleDefects) && result.visibleDefects.length
                ? result.visibleDefects.join(', ')
                : 'No obvious defects identified in the image.'}</p>

              <b>Reuse suggestion</b>
              <p>{result.reuseRecommendation || 'Further assessment recommended.'}</p>

              <b>Summary</b>
              <p>{result.summary || 'No additional summary available.'}</p>
            </div>

            <div className="result-disclaimer">
              {result.inspectionRequired
                ? 'Physical site inspection recommended.'
                : 'This is only a preliminary visual assessment.'}
              {' '}AI cannot verify structural strength or hidden defects. Do not treat this result as a safety certificate.
            </div>
          </div>
        ) : (
          <div className="result-empty">
            <div>✧</div>
            <b>Your assessment will appear here</b>
            <p>Upload a material image and start the quality check to see the result.</p>
          </div>
        )}
      </section>
    </div>
  </>
}
function Nearby({materials,onBrowse}) { return <><PageHeading eyebrow="LOCATION DISCOVERY" title="Materials near you" subtitle="Explore reusable construction materials available around your area." action={<button className="btn-primary" onClick={onBrowse}>Browse all materials</button>}/><div className="map-placeholder"><div className="map-grid"/><div className="map-center"><span>⌖</span><b>Map integration area</b><small>Connect browser geolocation and a map provider to show live nearby listings.</small></div>{['top:25%;left:24%','top:54%;left:65%','top:32%;left:76%','top:70%;left:35%'].map((p,i)=><div className="map-pin" style={Object.fromEntries(p.split(';').map(x=>x.split(':')))} key={i}>♧</div>)}</div><section className="panel table-panel"><div className="panel-head"><div><h3>Nearby material suppliers</h3><p>Sample locations in Bengaluru</p></div></div><MaterialTable materials={materials}/></section></> }
function Orders() { return <><PageHeading eyebrow="TRANSACTIONS" title="Orders & enquiries" subtitle="Track purchase requests and seller responses."/><div className="stats-grid three"><Stat icon="◷" label="Pending" value="3" change="Awaiting response" tone="orange"/><Stat icon="✓" label="Confirmed" value="5" change="Ready to proceed" tone="green"/><Stat icon="⇄" label="Completed" value="12" change="All time" tone="blue"/></div><section className="panel table-panel"><div className="panel-head"><div><h3>Recent orders</h3><p>Demo transaction records</p></div></div><div className="table-scroll"><table><thead><tr><th>ORDER ID</th><th>MATERIAL</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{[['RB-1024','Reclaimed bricks','11 Dec 2026','₹15,000','Pending'],['RB-1023','Salvaged teak wood','10 Dec 2026','₹8,500','Confirmed'],['RB-1022','Steel bars','08 Dec 2026','₹21,600','Completed']].map(r=><tr>{r.map((c,i)=><td>{i===4?<span className="status">{c}</span>:c}</td>)}</tr>)}</tbody></table></div></section></> }
function Profile({role,notify}) { return <><PageHeading eyebrow="ACCOUNT SETTINGS" title="Your profile" subtitle="Manage your ReBuild AI account information."/><section className="panel profile-panel"><div className="profile-cover"/><div className="profile-main"><div className="avatar profile-avatar">{role==='Seller'?'ST':'BY'}</div><div><h2>Sample {role}</h2><p>{role} account · Bengaluru, India</p></div><button className="btn-light" onClick={()=>notify('Profile editing will be connected to the backend.')}>Edit profile</button></div><div className="profile-fields"><div><small>FULL NAME</small><b>Sample {role}</b></div><div><small>EMAIL ADDRESS</small><b>demo@rebuildai.in</b></div><div><small>ACCOUNT TYPE</small><b>{role}</b></div><div><small>LOCATION</small><b>Bengaluru, Karnataka</b></div></div></section></> }

export default App
