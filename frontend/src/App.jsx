import { useEffect, useMemo, useState } from 'react'
import { api } from './api'

const STATUSES = ['To do', 'Doing', 'Done']
const today = () => new Date().toISOString().slice(0, 10)
const dateLabel = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'
const initials = name => (name || 'U').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()

function Brand({ compact = false }) {
  return <div className="brand"><div className="brand-mark">G</div>{!compact && <div><strong>GawainBoard</strong><span>GROUP PROJECT KANBAN</span></div>}</div>
}
function Field({ label, ...props }) { return <label className="field"><span>{label}</span><input {...props}/></label> }
function Modal({ title, onClose, children }) { return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><section className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div> }

export default function App() {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true)
  const [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState(''), [busy, setBusy] = useState(false)
  const [page, setPage] = useState('Overview'), [boards, setBoards] = useState([]), [boardId, setBoardId] = useState('')
  const [cards, setCards] = useState([]), [members, setMembers] = useState([]), [stats, setStats] = useState({member_open_cards:[],overdue_cards:[]})
  const [comments, setComments] = useState([]), [commentCard, setCommentCard] = useState(null)
  const [search, setSearch] = useState(''), [modal, setModal] = useState(null), [notice, setNotice] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [form, setForm] = useState({}), [commentText, setCommentText] = useState('')
  const owner = user?.role === 'owner'
  const selectedBoard = boards.find(b => String(b.id) === String(boardId))
  const visibleCards = useMemo(() => {
  return cards.filter(card =>
    `${card.title} ${card.description || ''} ${card.assignee_name || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )
}, [cards, search])
  const PAGE_SIZE = 20
const totalPages = Math.max(1, Math.ceil(visibleCards.length / PAGE_SIZE))
const safePage = Math.min(currentPage, totalPages)

const paginatedCards = visibleCards.slice(
  (safePage - 1) * PAGE_SIZE,
  safePage * PAGE_SIZE
)

  useEffect(() => { api.get('session.php').then(d => setUser(d.user || null)).catch(() => {}).finally(() => setLoading(false)) }, [])
  useEffect(() => { if (user) loadBoards() }, [user])
  useEffect(() => { if (boardId && user) loadBoardData() }, [boardId, user])
  async function loadBoards() {
    try { const data = await api.get('boards.php'); setBoards(data); if (data.length) setBoardId(String(data[0].id)); else setBoardId('') }
    catch (e) { notify(e.message) }
  }
  async function loadBoardData() {
    try {
      const [c,m,s] = await Promise.all([api.get(`cards.php?board_id=${boardId}`), api.get(`members.php?board_id=${boardId}`), api.get(`dashboard.php?board_id=${boardId}`)])
      setCards(c); setMembers(m); setStats(s)
    } catch (e) { notify(e.message) }
  }
  function notify(message) { setNotice(message); window.clearTimeout(window.__gbNotice); window.__gbNotice = window.setTimeout(() => setNotice(''), 3600) }
  async function login(e) {
    e.preventDefault(); setLoginError(''); setBusy(true)
    try { const d = await api.post('login.php', { email, password }); setUser(d.user); setPage('Overview'); setPassword('') }
    catch (e) { setLoginError(e.message) } finally { setBusy(false) }
  }
  async function logout() { try { await api.post('logout.php', {}) } catch {} setUser(null); setBoards([]); setCards([]); setBoardId(''); setPage('Overview') }
  async function refresh() { await loadBoards(); if (boardId) await loadBoardData() }
  function openModal(type, item = {}) {
    setForm(type === 'board' ? { title:item.title || '', description:item.description || '' } :
      type === 'card' ? { title:item.title || '', description:item.description || '', due_date:item.due_date || today(), assigned_to:item.assigned_to || (members.find(m=>m.id !== user.id)?.id || members[0]?.id || ''), status:item.status || 'To do' } :
      type === 'member' ? { user_id:'' } : { content:item.content || '' })
    setModal({ type, item })
  }
  async function saveModal(e) {
    e.preventDefault()
    const {type,item} = modal
    try {
      if (type === 'board') item.id ? await api.put(`boards.php?id=${item.id}`, form) : await api.post('boards.php', form)
      if (type === 'card') item.id ? await api.put(`cards.php?id=${item.id}`, {...form, board_id:Number(boardId), assigned_to:Number(form.assigned_to)}) : await api.post('cards.php', {...form, board_id:Number(boardId), assigned_to:Number(form.assigned_to)})
      if (type === 'member') await api.post('members.php', {board_id:Number(boardId), user_id:Number(form.user_id)})
      if (type === 'comment') item.id ? await api.put(`comments.php?id=${item.id}`, form) : await api.post('comments.php', {card_id:commentCard.id, ...form})
      setModal(null); notify('Changes saved successfully'); await refresh()
      if (type === 'comment' && commentCard) await loadComments(commentCard)
    } catch (e) { notify(e.message) }
  }
  async function remove(type, item) {
    if (!window.confirm(`Delete this ${type}? This action cannot be undone.`)) return
    try {
      if (type === 'board') await api.del(`boards.php?id=${item.id}`)
      if (type === 'card') await api.del(`cards.php?id=${item.id}`)
      if (type === 'member') await api.del(`members.php?board_id=${boardId}&user_id=${item.id}`)
      if (type === 'comment') await api.del(`comments.php?id=${item.id}`)
      notify(`${type[0].toUpperCase()+type.slice(1)} deleted`); await refresh()
      if (type === 'comment' && commentCard) await loadComments(commentCard)
    } catch (e) { notify(e.message) }
  }
  async function moveCard(card, status) {
    try { await api.put(`cards.php?id=${card.id}`, {status}); await loadBoardData() } catch(e) { notify(e.message) }
  }
  async function loadComments(card) {
    setCommentCard(card)
    try { setComments(await api.get(`comments.php?card_id=${card.id}`)) } catch(e) { notify(e.message) }
  }

  if (loading) return <div className="loading-screen"><Brand/><div className="spinner"/></div>
  if (!user) return <main className="login-screen">
    <div className="login-art"><div className="art-glow"/><div className="art-content"><Brand/><div className="art-copy"><span className="eyebrow">PLAN BETTER. WORK TOGETHER.</span><h1>Every task.<br/><em>One clear direction.</em></h1><p>Bring your group project into focus. Assign work, track progress, and finish together.</p><div className="art-stats"><div><b>01</b><span>Organize</span></div><div><b>02</b><span>Collaborate</span></div><div><b>03</b><span>Complete</span></div></div></div><div className="art-footer">GawainBoard · Group Project Kanban</div></div></div>
    <div className="login-panel"><div className="login-box"><div className="mobile-brand"><Brand/></div><span className="eyebrow">WELCOME BACK</span><h2>Sign in to your workspace</h2><p className="muted">Use your assigned account to continue.</p>

<form onSubmit={login} className="login-form">
  <Field
    label="Username or Email"
    type="text"
    placeholder="Enter username or email"
    value={email}
    onChange={e => setEmail(e.target.value)}
    required
    autoComplete="username"
  />

  <Field
    label="Password"
    type="password"
    placeholder="Enter your password"
    value={password}
    onChange={e => setPassword(e.target.value)}
    required
    autoComplete="current-password"
  />

  {loginError && <div className="error-box">{loginError}</div>}

  <button className="primary-btn sign-btn" disabled={busy}>
    {busy ? 'Signing in…' : 'Sign in'} <span>→</span>
  </button>
</form>


<div className="demo-box">
  <div className="demo-title">
    <span className="demo-dot" /> DEMO ACCESS
  </div>

  <div className="demo-row">
    <span>Board Owner - Kenjie Donque</span>
    <button type="button" onClick={() => {
      setEmail('kenjie.owner@gmail.com');
      setPassword('owner123');
    }}>
      Use account <b>↗</b>
    </button>
  </div>
  <small>kenjie.owner@gmail.com | owner123</small>

  <div className="demo-separator" />

  <div className="demo-row">
    <span>John Reyes</span>
    <button type="button" onClick={() => {
      setEmail('reyes@gmail.com');
      setPassword('member123');
    }}>
      Use account <b>↗</b>
    </button>
  </div>
  <small>reyes@gmail.com | member123</small>

  <div className="demo-separator" />

  <div className="demo-row">
    <span>Alex Santos</span>
    <button type="button" onClick={() => {
      setEmail('santos@gmail.com');
      setPassword('member123');
    }}>
      Use account <b>↗</b>
    </button>
  </div>
  <small>santos@gmail.com | member123</small>
</div>
<div className="login-credit">Developed by <strong>Donque, Kenjie</strong></div>
    </div></div>
  </main>

  const nav = [{name:'Overview',icon:'◫'},{name:'My boards',icon:'▦'},{name:'Tasks',icon:'☷'},{name:'Members',icon:'♙'}]
  return <div className="app-shell">
    <aside className="sidebar"><div className="side-brand"><Brand/></div><div className="workspace-label">WORKSPACE</div><nav>{nav.map(n=><button key={n.name} className={`nav-item ${page===n.name?'active':''}`} onClick={()=>setPage(n.name)}><span className="nav-icon">{n.icon}</span>{n.name}{n.name==='Tasks' && <span className="nav-count">{cards.length}</span>}</button>)}</nav><div className="side-board"><span className="workspace-label">CURRENT BOARD</span>{boards.length ? <select value={boardId} onChange={e=>setBoardId(e.target.value)}>{boards.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select> : <p>No boards yet</p>}</div><div className="side-bottom"><div className="profile-mini"><div className="avatar">{initials(user.full_name)}</div><div><b>{user.full_name}</b><span>{owner?'Board owner':'Member'}</span></div></div><div className="credit-side">Developed by Donque, Kenjie</div></div></aside>
    <main className="main-area"><header className="topbar"><div><span className="breadcrumb">GAWAINBOARD</span><span className="crumb-slash">/</span><strong>{page}</strong></div><div className="top-actions"><span className="role-pill">{owner?'OWNER ACCESS':'MEMBER ACCESS'}</span><button className="logout-btn" onClick={logout}><span>↪</span> Log out</button></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><span className="eyebrow">YOUR PROJECT, IN FOCUS</span><h1>{page==='Overview'?'Good work starts with a clear plan.':page}</h1><p>{page==='Overview'?'Here’s what is happening across your group project.':page==='My boards'?'Manage the project spaces your team works in.':page==='Tasks'?'Track every task from start to finish.':'See who is working with you.'}</p></div>{owner && page==='My boards' && <button className="primary-btn" onClick={()=>openModal('board')}>＋ New board</button>}</div>
        {!boards.length ? <section className="empty-state"><div className="empty-icon">▦</div><h2>No boards yet</h2><p>{owner?'Create your first board to start organizing your group project.':'You have not been added to a board yet.'}</p>{owner&&<button className="primary-btn" onClick={()=>openModal('board')}>＋ Create your first board</button>}</section> :
        <>
          {page==='Overview' && <><div className="stats-grid"><Stat label="TOTAL TASKS" value={cards.length} note="Across this board" icon="☷"/><Stat label="TO DO" value={cards.filter(c=>c.status==='To do').length} note="Waiting to start" icon="◷"/><Stat label="IN PROGRESS" value={cards.filter(c=>c.status==='Doing').length} note="Being worked on" icon="↗"/><Stat label="OVERDUE" value={stats.overdue_cards?.length||0} note="Needs attention" icon="!" alert/></div><div className="section-grid"><section className="panel"><div className="panel-head"><div><h3>Task progress</h3><p>Current board · {selectedBoard?.title}</p></div><button className="text-btn" onClick={()=>setPage('Tasks')}>View tasks →</button></div><div className="progress-list">{STATUSES.map((s,i)=>{const count=cards.filter(c=>c.status===s).length;return <div className="progress-item" key={s}><div className="progress-meta"><span>{s}</span><b>{count}</b></div><div className="progress-track"><i className={`progress-${i}`} style={{width:`${cards.length?count/cards.length*100:0}%`}}/></div></div>})}</div></section><section className="panel"><div className="panel-head"><div><h3>Overdue tasks</h3><p>Open tasks past their due date</p></div><span className="tiny-alert">{stats.overdue_cards?.length||0}</span></div>{stats.overdue_cards?.length ? <div className="overdue-list">{stats.overdue_cards.map(c=><div className="overdue-item" key={c.id}><div><b>{c.title}</b><span>{c.assigned_member||'Unassigned'} · {dateLabel(c.due_date)}</span></div><span className="status-badge overdue">Overdue</span></div>)}</div>:<div className="calm-empty">You're all caught up. No overdue tasks.</div>}</section></div><section className="panel member-work"><div className="panel-head"><div><h3>Open cards per member</h3><p>Tasks not yet marked as done</p></div></div>{stats.member_open_cards?.length ? stats.member_open_cards.map(m=><div className="member-progress" key={m.id}><div className="avatar">{initials(m.full_name)}</div><b>{m.full_name}</b><div className="member-bar"><i style={{width:`${Math.min(100,Number(m.open_cards)*12)}%`}}/></div><strong>{m.open_cards}</strong><span>open</span></div>):<div className="calm-empty">No member task data available.</div>}</section></>}
          {page==='My boards' && <section className="board-grid">{boards.map(b=><article className="board-card" key={b.id}><div className="board-card-top"><div className="board-symbol">▦</div>{owner&&<div className="inline-actions"><button className="icon-btn" title="Edit board" onClick={()=>openModal('board',b)}>✎</button><button className="icon-btn danger" title="Delete board" onClick={()=>remove('board',b)}>⌫</button></div>}</div><h3>{b.title}</h3><p>{b.description||'A shared space for your team tasks and progress.'}</p><div className="board-card-foot"><span>{members.length} members · {cards.filter(c=>String(c.board_id)===String(b.id)).length} tasks</span><button className="text-btn" onClick={()=>{setBoardId(String(b.id));setPage('Tasks')}}>Open board →</button></div></article>)}</section>}
          {page==='Tasks' && <><div className="toolbar"><div className="search-wrap"><span>⌕</span><input placeholder="Search tasks or assignees…" value={search} onChange={e=>{setSearch(e.target.value);setCurrentPage(1)}}/></div><div className="toolbar-right"><span className="result-count">{visibleCards.length} tasks</span>{owner&&<button className="primary-btn" onClick={()=>openModal('card')}>＋ Add task</button>}</div></div><div className="kanban">{STATUSES.map(status=><section className="kanban-column" key={status}><div className="column-head"><span className={`column-dot dot-${status.replace(' ','').toLowerCase()}`}/><b>{status}</b><span className="column-count">{visibleCards.filter(c=>c.status===status).length}</span></div>{paginatedCards.filter(card => card.status === status).map(card => <article className="task-card" key={card.id}><div className="task-card-top"><span className="task-id">TASK-{String(card.id).padStart(3,'0')}</span>{owner&&<div className="inline-actions"><button className="icon-btn" onClick={()=>openModal('card',card)}>✎</button><button className="icon-btn danger" onClick={()=>remove('card',card)}>⌫</button></div>}</div><h4>{card.title}</h4>{card.description&&<p>{card.description}</p>}<div className="task-card-meta"><span className={card.due_date<today()&&card.status!=='Done'?'due overdue-text':'due'}>◷ {dateLabel(card.due_date)}</span><span className="assignee"><i>{initials(card.assignee_name)}</i>{card.assignee_name}</span></div><div className="task-card-bottom"><button className="text-btn" onClick={()=>loadComments(card)}>Comments</button><select aria-label="Change task status" value={card.status} onChange={e=>moveCard(card,e.target.value)}><option>To do</option><option>Doing</option><option>Done</option></select></div></article>)}{!visibleCards.some(c=>c.status===status)&&<div className="column-empty">No tasks here yet</div>}</section>)}</div>

{totalPages > 1 && (
  <div className="pagination">
    <button
      className="secondary-btn"
      disabled={safePage === 1}
      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
    >
      Previous
    </button>

    <span>
      Page {safePage} of {totalPages}
    </span>

    <button
      className="secondary-btn"
      disabled={safePage === totalPages}
      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
    >
      Next
    </button>
  </div>
)}
</>}
          {page==='Members' && <><div className="toolbar"><div><b className="board-context">{selectedBoard?.title}</b><span className="muted small"> · {members.length} people</span></div>{owner&&<button className="primary-btn" onClick={()=>openModal('member')}>＋ Add member</button>}</div><section className="panel table-panel"><div className="table-head"><span>TEAM MEMBER</span><span>ROLE</span><span>OPEN TASKS</span><span>ACTION</span></div>{members.map(m=><div className="table-row" key={m.id}><div className="member-cell"><div className="avatar">{initials(m.full_name)}</div><div><b>{m.full_name}</b><span>{m.email||'Team account'}</span></div></div><span className="role-text">{m.role==='owner'?'Board owner':'Member'}</span><span>{stats.member_open_cards?.find(x=>String(x.id)===String(m.id))?.open_cards ?? '—'}</span><span>{owner&&m.role!=='owner'?<button className="text-btn danger-text" onClick={()=>remove('member',m)}>Remove</button>:<span className="muted">—</span>}</span></div>)}</section><p className="helper-note">Only board owners can invite or remove members. Members can view their boards and update task status.</p></>}
        </>}
      </div>
      <footer className="app-footer"><span>GawainBoard <i>·</i> Group Project Kanban</span><span>Developed by Donque, Kenjie</span></footer>
    </main>
    {notice&&<div className="toast">{notice}</div>}
    {modal&&<Modal title={`${modal.item.id?'Edit':'New'} ${modal.type==='card'?'task':modal.type}`} onClose={()=>setModal(null)}><form className="modal-form" onSubmit={saveModal}>
      {modal.type==='board'&&<><Field label="Board title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required maxLength="150" placeholder="e.g. IT304 Group Project"/><label className="field"><span>Description</span><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows="3" placeholder="What is this board about?"/></label></>}
      {modal.type==='card'&&<><Field label="Task title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required maxLength="200" placeholder="Enter task title"/><label className="field"><span>Description</span><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows="3" placeholder="Add details for this task"/></label><div className="form-two"><Field label="Due date" type="date" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})} required/><label className="field"><span>Status</span><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></label></div><label className="field"><span>Assign to</span><select value={form.assigned_to} onChange={e=>setForm({...form,assigned_to:e.target.value})} required><option value="">Choose a board member</option>{members.map(m=><option value={m.id} key={m.id}>{m.full_name}</option>)}</select></label></>}
      {modal.type==='member'&&<label className="field"><span>Select member account</span><input type="number" min="1" value={form.user_id} onChange={e=>setForm({...form,user_id:e.target.value})} required placeholder="Enter existing member user ID"/><small className="muted">Enter the ID of an existing account with the Member role.</small></label>}
      {modal.type==='comment'&&<label className="field"><span>Comment</span><textarea value={form.content} onChange={e=>setForm({...form,content:e.target.value})} rows="4" required placeholder="Write a comment…"/></label>}
      <div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal(null)}>Cancel</button><button className="primary-btn">{modal.item.id?'Save changes':'Create'}</button></div>
    </form></Modal>}
    {commentCard&&<Modal title={`Comments · ${commentCard.title}`} onClose={()=>{setCommentCard(null);setComments([])}}><div className="comments-list">{comments.length?comments.map(c=><div className="comment" key={c.id}><div className="avatar">{initials(c.full_name)}</div><div className="comment-body"><div><b>{c.full_name}</b><span>{new Date(c.created_at).toLocaleString()}</span></div><p>{c.content}</p><div className="comment-actions">{(Number(c.user_id)===Number(user.id)||owner)&&<><button className="text-btn" onClick={()=>openModal('comment',c)}>Edit</button><button className="text-btn danger-text" onClick={()=>remove('comment',c)}>Delete</button></>}</div></div></div>):<div className="calm-empty">No comments yet. Start the conversation.</div>}</div><form className="comment-compose" onSubmit={async e=>{e.preventDefault();try{await api.post('comments.php',{card_id:commentCard.id,content:commentText});setCommentText('');await loadComments(commentCard)}catch(err){notify(err.message)}}}><textarea rows="2" placeholder="Add a comment…" value={commentText} onChange={e=>setCommentText(e.target.value)} required/><button className="primary-btn">Send</button></form></Modal>}
  </div>
}
function Stat({label,value,note,icon,alert}) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><i className={alert?'stat-icon alert-icon':'stat-icon'}>{icon}</i></div><strong>{value}</strong><small>{note}</small></div> }
