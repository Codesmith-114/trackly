import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import CircularProgress from '../components/CircularProgress';
import ActivityFeed from '../components/ActivityFeed';
import { LogOut, LayoutDashboard, FolderKanban, Megaphone, ClipboardList, RefreshCw, PlusCircle, X, AlertCircle, Activity, Menu } from 'lucide-react';

const API = 'http://localhost:5000/api';
const POLL_MS = 20000;

const Modal = ({ title, onClose, children }) => (
  <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:'1rem' }}>
    <div className="glass-panel" style={{ width:'100%',maxWidth:'500px',padding:'2rem',animation:'fadeIn 0.2s ease' }}>
      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.5rem' }}>
        <h3>{title}</h3>
        <button onClick={onClose} style={{ background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer' }}><X size={22}/></button>
      </div>
      {children}
    </div>
  </div>
);

const statusColors = { Pending:'badge-pending','In Progress':'badge-progress',Completed:'badge-completed',Overdue:'badge-danger' };
const catColors = {
  General:{bg:'rgba(99,102,241,0.12)',color:'#a5b4fc',border:'rgba(99,102,241,0.3)'},
  Exam:{bg:'rgba(239,68,68,0.12)',color:'#fca5a5',border:'rgba(239,68,68,0.3)'},
  Assignment:{bg:'rgba(245,158,11,0.12)',color:'#fcd34d',border:'rgba(245,158,11,0.3)'},
  Holiday:{bg:'rgba(16,185,129,0.12)',color:'#6ee7b7',border:'rgba(16,185,129,0.3)'},
  Event:{bg:'rgba(59,130,246,0.12)',color:'#93c5fd',border:'rgba(59,130,246,0.3)'},
  Urgent:{bg:'rgba(220,38,38,0.18)',color:'#f87171',border:'rgba(220,38,38,0.4)'},
};

export default function TeacherDashboard() {
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [activity, setActivity] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectLogs, setProjectLogs] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const [showProjModal, setShowProjModal] = useState(false);
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [projForm, setProjForm] = useState({ title:'',description:'',deadline:'',status:'Pending',assigned_students:[] });
  const [annForm, setAnnForm] = useState({ title:'',content:'',category:'General' });
  const [asnForm, setAsnForm] = useState({ title:'',description:'',due_date:'',max_marks:100,assigned_students:[],project_id:'' });
  const [err, setErr] = useState('');

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  const H = { Authorization: `Bearer ${token}` };

  const fetchAll = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        axios.get(`${API}/projects`, { headers: H }),
        axios.get(`${API}/announcements`, { headers: H }),
        axios.get(`${API}/assignments`, { headers: H }),
        axios.get(`${API}/auth/students`, { headers: H }),
        axios.get(`${API}/progress/recent`, { headers: H }),
      ]);
      const [p, a, asgn, s, act] = results;
      if (p.status === 'fulfilled')    setProjects(p.value.data);
      if (a.status === 'fulfilled')    setAnnouncements(a.value.data);
      if (asgn.status === 'fulfilled') setAssignments(asgn.value.data);
      if (s.status === 'fulfilled')    setStudents(s.value.data);
      if (act.status === 'fulfilled')  setActivity(act.value.data);
      setLastRefresh(new Date());
    } catch(e) { console.error('fetchAll error:', e); }
  }, [token]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Auto-poll every 20s for continuous monitoring
  useEffect(() => {
    const iv = setInterval(fetchAll, POLL_MS);
    return () => clearInterval(iv);
  }, [fetchAll]);

  const openProject = async (p) => {
    setSelectedProject(p);
    setTab('monitor');
    try {
      const [logs, tasks] = await Promise.all([
        axios.get(`${API}/progress/project/${p._id}`, { headers: H }),
        axios.get(`${API}/tasks/project/${p._id}`, { headers: H }),
      ]);
      setProjectLogs(logs.data); setProjectTasks(tasks.data);
    } catch(e) { console.error(e); }
  };

  const toggle = (form, setForm, id) => setForm({
    ...form, assigned_students: form.assigned_students.includes(id)
      ? form.assigned_students.filter(x => x !== id)
      : [...form.assigned_students, id]
  });

  const submitProj = async (e) => {
    e.preventDefault(); setErr('');
    try { await axios.post(`${API}/projects`, projForm, { headers: H }); setShowProjModal(false); fetchAll(); }
    catch(e) { setErr(e.response?.data?.message || 'Error'); }
  };
  const submitAnn = async (e) => {
    e.preventDefault(); setErr('');
    try { await axios.post(`${API}/announcements`, annForm, { headers: H }); setShowAnnModal(false); fetchAll(); }
    catch(e) { setErr(e.response?.data?.message || 'Error'); }
  };
  const submitAsn = async (e) => {
    e.preventDefault(); setErr('');
    try { await axios.post(`${API}/assignments`, asnForm, { headers: H }); setShowAssignModal(false); fetchAll(); }
    catch(e) { setErr(e.response?.data?.message || 'Error'); }
  };
  const logout = () => { localStorage.clear(); navigate('/login'); };

  const navItems = [
    ['overview','Overview',<LayoutDashboard size={18}/>],
    ['projects','Projects',<FolderKanban size={18}/>],
    ['assignments','Assignments',<ClipboardList size={18}/>],
    ['announcements','Announcements',<Megaphone size={18}/>],
    ['activity','Live Activity',<Activity size={18}/>],
  ];

  return (
    <div className="dashboard-container">
      <button className="hamburger-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
        {sidebarOpen ? <X size={22}/> : <Menu size={22}/>}
      </button>
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}/>}

      <div className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo"><FolderKanban/> Trackly</div>
        <nav>
          {navItems.map(([t,l,ic]) => (
            <a key={t} href="#" className={`nav-link ${tab===t?'active':''}`}
              onClick={e=>{e.preventDefault();setTab(t);setSelectedProject(null);setSidebarOpen(false);}}>
              {ic} {l}
            </a>
          ))}
        </nav>
        <div style={{marginTop:'auto'}}>
          <div style={{padding:'0.75rem',background:'rgba(255,255,255,0.05)',borderRadius:'8px',marginBottom:'1rem',fontSize:'0.8rem'}}>
            <p style={{color:'var(--text-muted)'}}>Teacher</p>
            <p style={{fontWeight:600}}>{user?.name}</p>
            <p style={{color:'var(--text-muted)',fontSize:'0.7rem'}}>Auto-refresh every 20s</p>
          </div>
          <button className="btn-secondary" style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:'0.5rem'}} onClick={logout}>
            <LogOut size={16}/> Logout
          </button>
        </div>
      </div>

      <div className="main-content">

        {/* OVERVIEW */}
        {tab==='overview' && (
          <>
            <div className="dashboard-header">
              <div className="header-title">
                <h2>Welcome, Prof. {user?.name?.split(' ')[0]}</h2>
                <p>Last refreshed: {lastRefresh.toLocaleTimeString()}</p>
              </div>
              <div style={{display:'flex',gap:'0.5rem'}}>
                <button className="btn-secondary" style={{display:'flex',gap:'0.4rem',alignItems:'center',padding:'0.5rem 1rem'}} onClick={fetchAll}>
                  <RefreshCw size={15}/> Refresh
                </button>
                <button className="btn-primary" style={{width:'auto',display:'flex',gap:'0.4rem',alignItems:'center',padding:'0.5rem 1rem'}}
                  onClick={()=>{setErr('');setShowProjModal(true);}}>
                  <PlusCircle size={15}/> New Project
                </button>
              </div>
            </div>

            {/* Stats */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:'1rem',marginBottom:'2rem'}}>
              {[
                {label:'Projects',value:projects.length,color:'#818cf8'},
                {label:'In Progress',value:projects.filter(p=>p.status==='In Progress').length,color:'#fcd34d'},
                {label:'Completed',value:projects.filter(p=>p.status==='Completed').length,color:'#6ee7b7'},
                {label:'Assignments',value:assignments.length,color:'#93c5fd'},
                {label:'Students',value:students.length,color:'#f9a8d4'},
              ].map(s=>(
                <div key={s.label} className="glass-panel" style={{padding:'1rem',textAlign:'center'}}>
                  <p style={{fontSize:'1.75rem',fontWeight:700,color:s.color}}>{s.value}</p>
                  <p style={{fontSize:'0.75rem',color:'var(--text-muted)',marginTop:'0.25rem'}}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Circular progress grid */}
            <h3 style={{marginBottom:'1.25rem'}}>Project Progress Overview</h3>
            {projects.length === 0
              ? <p style={{color:'var(--text-muted)'}}>No projects yet.</p>
              : <div style={{display:'flex',flexWrap:'wrap',gap:'1.5rem',marginBottom:'2.5rem'}}>
                  {projects.map(p => (
                    <div key={p._id} className="glass-panel" style={{padding:'1.5rem',textAlign:'center',cursor:'pointer',transition:'transform 0.2s'}}
                      onClick={()=>openProject(p)}
                      onMouseEnter={e=>e.currentTarget.style.transform='translateY(-4px)'}
                      onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                      <CircularProgress pct={Math.round(p.overall_progress)} size={90}/>
                      <p style={{marginTop:'0.75rem',fontWeight:600,fontSize:'0.9rem',maxWidth:120}}>{p.title}</p>
                      <span className={`badge ${statusColors[p.status]||'badge-pending'}`} style={{marginTop:'0.4rem',display:'inline-block'}}>
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
            }

            {/* Recent activity preview */}
            <h3 style={{marginBottom:'1rem'}}>Recent Student Activity</h3>
            <div className="glass-panel" style={{padding:'1.25rem'}}>
              <ActivityFeed logs={activity.slice(0,8)} maxHeight="300px"/>
            </div>
          </>
        )}

        {/* PROJECT MONITOR */}
        {tab==='monitor' && selectedProject && (
          <>
            <div className="dashboard-header">
              <div className="header-title">
                <h2>{selectedProject.title}</h2>
                <p>Live project monitoring — updates every 20s</p>
              </div>
              <div style={{display:'flex',gap:'0.5rem',alignItems:'center'}}>
                <span className={`badge ${statusColors[selectedProject.status]||'badge-pending'}`}>{selectedProject.status}</span>
                <button className="btn-secondary" style={{padding:'0.5rem',display:'flex'}} onClick={()=>openProject(selectedProject)}><RefreshCw size={15}/></button>
              </div>
            </div>

            {/* Big ring + task breakdown */}
            <div style={{display:'grid',gridTemplateColumns:'auto 1fr',gap:'2rem',alignItems:'start',marginBottom:'2rem'}}>
              <div className="glass-panel" style={{padding:'2rem',textAlign:'center'}}>
                <CircularProgress pct={Math.round(selectedProject.overall_progress)} size={140} stroke={12}/>
                <p style={{marginTop:'1rem',fontSize:'0.85rem',color:'var(--text-muted)'}}>Overall Progress</p>
                <p style={{fontSize:'0.8rem',color:'var(--text-muted)',marginTop:'0.25rem'}}>
                  Due: {new Date(selectedProject.deadline).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                </p>
              </div>
              <div className="glass-panel" style={{padding:'1.5rem'}}>
                <h4 style={{marginBottom:'1rem'}}>Task Breakdown</h4>
                {projectTasks.length === 0
                  ? <p style={{color:'var(--text-muted)',fontSize:'0.875rem'}}>No tasks assigned to this project.</p>
                  : projectTasks.map(t => (
                      <div key={t._id} style={{marginBottom:'1rem'}}>
                        <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.875rem',marginBottom:'4px'}}>
                          <span>{t.title} <span style={{color:'var(--text-muted)',fontSize:'0.75rem'}}>({t.assigned_to?.name})</span></span>
                          <span style={{fontWeight:700,color:'var(--primary)'}}>{t.progress_percentage}%</span>
                        </div>
                        <div className="progress-bar-container">
                          <div className="progress-bar" style={{
                            width:`${t.progress_percentage}%`,
                            background: t.progress_percentage>=100?'#10B981':t.progress_percentage>=60?'#4F46E5':'#F59E0B'
                          }}/>
                        </div>
                        <span className={`badge ${statusColors[t.status]||'badge-pending'}`} style={{fontSize:'0.65rem',marginTop:'4px',display:'inline-block'}}>{t.status}</span>
                      </div>
                    ))
                }
              </div>
            </div>

            {/* Activity log */}
            <h3 style={{marginBottom:'1rem'}}>Update History</h3>
            <div className="glass-panel" style={{padding:'1.25rem'}}>
              <ActivityFeed logs={projectLogs} maxHeight="450px"/>
            </div>
          </>
        )}

        {/* PROJECTS TAB */}
        {tab==='projects' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>All Projects</h2><p>Click a project card to monitor it live.</p></div>
              <button className="btn-primary" style={{width:'auto',display:'flex',gap:'0.5rem',alignItems:'center'}} onClick={()=>{setErr('');setShowProjModal(true);}}>
                <PlusCircle size={16}/> New Project
              </button>
            </div>
            <div className="card-grid">
              {projects.length===0 ? <p style={{color:'var(--text-muted)'}}>No projects yet.</p>
                : projects.map(p=>(
                  <div key={p._id} className="glass-panel data-card" style={{cursor:'pointer'}} onClick={()=>openProject(p)}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.75rem'}}>
                      <h3 style={{fontSize:'1rem'}}>{p.title}</h3>
                      <span className={`badge ${statusColors[p.status]||'badge-pending'}`}>{p.status}</span>
                    </div>
                    <div style={{display:'flex',justifyContent:'center',margin:'0.5rem 0'}}>
                      <CircularProgress pct={Math.round(p.overall_progress)} size={80}/>
                    </div>
                    <p style={{fontSize:'0.8rem',color:'var(--text-muted)',marginTop:'0.75rem'}}>
                      Due: {new Date(p.deadline).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                    </p>
                    <p style={{fontSize:'0.8rem',color:'var(--text-muted)'}}>Students: {p.assigned_students?.length||0}</p>
                  </div>
                ))}
            </div>
          </>
        )}

        {/* ASSIGNMENTS */}
        {tab==='assignments' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>Assignments</h2></div>
              <button className="btn-primary" style={{width:'auto',display:'flex',gap:'0.5rem',alignItems:'center'}} onClick={()=>{setErr('');setShowAssignModal(true);}}>
                <PlusCircle size={16}/> New Assignment
              </button>
            </div>
            <div className="card-grid">
              {assignments.length===0 ? <p style={{color:'var(--text-muted)'}}>No assignments yet.</p>
                : assignments.map(a=>{
                  const over=new Date(a.due_date)<new Date();
                  return (
                    <div key={a._id} className="glass-panel data-card" style={{borderLeft:`4px solid ${over?'#ef4444':'#4F46E5'}`}}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.5rem'}}>
                        <h3 style={{fontSize:'1rem'}}>{a.title}</h3>
                        <span className={`badge ${over?'badge-danger':'badge-progress'}`}>{over?'Overdue':'Active'}</span>
                      </div>
                      <p style={{fontSize:'0.8rem',color:'var(--text-muted)'}}>Due: {new Date(a.due_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</p>
                      <p style={{fontSize:'0.8rem',color:'var(--text-muted)'}}>Max: {a.max_marks} marks · {a.assigned_students?.length||0} students</p>
                    </div>
                  );
                })
              }
            </div>
          </>
        )}

        {/* ANNOUNCEMENTS */}
        {tab==='announcements' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>Announcements</h2></div>
              <button className="btn-primary" style={{width:'auto',display:'flex',gap:'0.5rem',alignItems:'center'}} onClick={()=>{setErr('');setShowAnnModal(true);}}>
                <PlusCircle size={16}/> Post
              </button>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
              {announcements.map(a=>{
                const c=catColors[a.category]||catColors.General;
                return (
                  <div key={a._id} className="glass-panel" style={{padding:'1.5rem',borderLeft:`4px solid ${c.border}`}}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.5rem'}}>
                      <h4>{a.title}</h4>
                      <span style={{background:c.bg,color:c.color,border:`1px solid ${c.border}`,padding:'0.2rem 0.6rem',borderRadius:'9999px',fontSize:'0.7rem',fontWeight:600}}>{a.category}</span>
                    </div>
                    <p style={{color:'var(--text-muted)',fontSize:'0.9rem'}}>{a.content}</p>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* LIVE ACTIVITY */}
        {tab==='activity' && (
          <>
            <div className="dashboard-header">
              <div className="header-title">
                <h2>Live Activity Feed</h2>
                <p>Auto-refreshes every 20s · Last: {lastRefresh.toLocaleTimeString()}</p>
              </div>
              <button className="btn-secondary" style={{display:'flex',gap:'0.4rem',alignItems:'center',padding:'0.5rem 1rem'}} onClick={fetchAll}>
                <RefreshCw size={15}/> Refresh Now
              </button>
            </div>
            <div className="glass-panel" style={{padding:'1.5rem'}}>
              <ActivityFeed logs={activity} maxHeight="600px"/>
            </div>
          </>
        )}
      </div>

      {/* CREATE PROJECT MODAL */}
      {showProjModal && (
        <Modal title="Create Project" onClose={()=>setShowProjModal(false)}>
          {err && <div className="alert alert-error"><AlertCircle size={14}/>{err}</div>}
          <form onSubmit={submitProj}>
            {[['Title','text','e.g. Capstone Project',projForm.title,v=>setProjForm({...projForm,title:v})],
              ['Description','text','What students must build',projForm.description,v=>setProjForm({...projForm,description:v})]
            ].map(([l,t,ph,val,fn])=>(
              <div className="input-group" key={l}>
                <label>{l}</label>
                {l==='Description'
                  ? <textarea className="input-field" rows={2} placeholder={ph} required value={val} onChange={e=>fn(e.target.value)} style={{resize:'vertical'}}/>
                  : <input className="input-field" type={t} placeholder={ph} required value={val} onChange={e=>fn(e.target.value)}/>
                }
              </div>
            ))}
            <div className="input-group">
              <label>Deadline</label>
              <input type="date" className="input-field" required value={projForm.deadline} onChange={e=>setProjForm({...projForm,deadline:e.target.value})}/>
            </div>
            <div className="input-group">
              <label>Status</label>
              <select className="input-field" value={projForm.status} onChange={e=>setProjForm({...projForm,status:e.target.value})}>
                {['Pending','In Progress','Completed','Overdue'].map(s=><option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Assign Students</label>
              <div style={{display:'flex',flexWrap:'wrap',gap:'0.4rem',marginTop:'0.25rem'}}>
                {students.map(s=>(
                  <button type="button" key={s._id} onClick={()=>toggle(projForm,setProjForm,s._id)}
                    style={{padding:'0.25rem 0.65rem',borderRadius:'9999px',fontSize:'0.78rem',cursor:'pointer',border:'1px solid',
                      background:projForm.assigned_students.includes(s._id)?'var(--primary)':'transparent',
                      color:projForm.assigned_students.includes(s._id)?'#fff':'var(--text-muted)',
                      borderColor:projForm.assigned_students.includes(s._id)?'var(--primary)':'var(--border-color)'}}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="btn-primary">Create Project</button>
          </form>
        </Modal>
      )}

      {/* POST ANNOUNCEMENT MODAL */}
      {showAnnModal && (
        <Modal title="Post Announcement" onClose={()=>setShowAnnModal(false)}>
          {err && <div className="alert alert-error"><AlertCircle size={14}/>{err}</div>}
          <form onSubmit={submitAnn}>
            <div className="input-group"><label>Title</label><input className="input-field" required value={annForm.title} onChange={e=>setAnnForm({...annForm,title:e.target.value})}/></div>
            <div className="input-group">
              <label>Category</label>
              <select className="input-field" value={annForm.category} onChange={e=>setAnnForm({...annForm,category:e.target.value})}>
                {['General','Exam','Assignment','Holiday','Event','Urgent'].map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="input-group"><label>Content</label><textarea className="input-field" rows={4} required value={annForm.content} onChange={e=>setAnnForm({...annForm,content:e.target.value})} style={{resize:'vertical'}}/></div>
            <button type="submit" className="btn-primary">Post</button>
          </form>
        </Modal>
      )}

      {/* CREATE ASSIGNMENT MODAL */}
      {showAssignModal && (
        <Modal title="Create Assignment" onClose={()=>setShowAssignModal(false)}>
          {err && <div className="alert alert-error"><AlertCircle size={14}/>{err}</div>}
          <form onSubmit={submitAsn}>
            <div className="input-group"><label>Title</label><input className="input-field" required value={asnForm.title} onChange={e=>setAsnForm({...asnForm,title:e.target.value})}/></div>
            <div className="input-group"><label>Description</label><textarea className="input-field" rows={2} required value={asnForm.description} onChange={e=>setAsnForm({...asnForm,description:e.target.value})} style={{resize:'vertical'}}/></div>
            <div className="input-group"><label>Due Date</label><input type="date" className="input-field" required value={asnForm.due_date} onChange={e=>setAsnForm({...asnForm,due_date:e.target.value})}/></div>
            <div className="input-group"><label>Max Marks</label><input type="number" className="input-field" min={1} value={asnForm.max_marks} onChange={e=>setAsnForm({...asnForm,max_marks:e.target.value})}/></div>
            <div className="input-group">
              <label>Link Project (optional)</label>
              <select className="input-field" value={asnForm.project_id} onChange={e=>setAsnForm({...asnForm,project_id:e.target.value})}>
                <option value="">— None —</option>
                {projects.map(p=><option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label>Assign Students</label>
              <div style={{display:'flex',flexWrap:'wrap',gap:'0.4rem',marginTop:'0.25rem'}}>
                {students.map(s=>(
                  <button type="button" key={s._id} onClick={()=>toggle(asnForm,setAsnForm,s._id)}
                    style={{padding:'0.25rem 0.65rem',borderRadius:'9999px',fontSize:'0.78rem',cursor:'pointer',border:'1px solid',
                      background:asnForm.assigned_students.includes(s._id)?'var(--primary)':'transparent',
                      color:asnForm.assigned_students.includes(s._id)?'#fff':'var(--text-muted)',
                      borderColor:asnForm.assigned_students.includes(s._id)?'var(--primary)':'var(--border-color)'}}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="btn-primary">Create Assignment</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
