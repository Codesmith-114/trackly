import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import CircularProgress from '../components/CircularProgress';
import ActivityFeed from '../components/ActivityFeed';
import {
  LogOut, LayoutDashboard, FolderKanban, Megaphone,
  ClipboardList, UploadCloud, Clock, AlertTriangle, Activity, Menu, X, CheckCircle2
} from 'lucide-react';

const API = 'http://localhost:5000/api';
const catColors = {
  General:{bg:'rgba(99,102,241,0.12)',color:'#a5b4fc',border:'rgba(99,102,241,0.3)'},
  Exam:{bg:'rgba(239,68,68,0.12)',color:'#fca5a5',border:'rgba(239,68,68,0.3)'},
  Assignment:{bg:'rgba(245,158,11,0.12)',color:'#fcd34d',border:'rgba(245,158,11,0.3)'},
  Holiday:{bg:'rgba(16,185,129,0.12)',color:'#6ee7b7',border:'rgba(16,185,129,0.3)'},
  Event:{bg:'rgba(59,130,246,0.12)',color:'#93c5fd',border:'rgba(59,130,246,0.3)'},
  Urgent:{bg:'rgba(220,38,38,0.18)',color:'#f87171',border:'rgba(220,38,38,0.4)'},
};
const getDaysLeft = (d) => Math.ceil((new Date(d) - new Date()) / 86400000);

export default function StudentDashboard() {
  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [history, setHistory] = useState([]);
  const [toggling, setToggling] = useState({});   // taskId → bool

  // submit form
  const [selTask, setSelTask] = useState('');
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [submitMsg, setSubmitMsg] = useState('');

  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  const H = { Authorization: `Bearer ${token}` };

  const fetchAll = useCallback(async () => {
    const results = await Promise.allSettled([
      axios.get(`${API}/projects`, { headers: H }),
      axios.get(`${API}/tasks/my-tasks`, { headers: H }),
      axios.get(`${API}/assignments`, { headers: H }),
      axios.get(`${API}/announcements`, { headers: H }),
      axios.get(`${API}/progress/my-history`, { headers: H }),
    ]);
    const [pr, ta, asgn, ann, hist] = results;
    if (pr.status === 'fulfilled')   setProjects(pr.value.data);
    if (ta.status === 'fulfilled')   setTasks(ta.value.data);
    if (asgn.status === 'fulfilled') setAssignments(asgn.value.data);
    if (ann.status === 'fulfilled')  setAnnouncements(ann.value.data);
    if (hist.status === 'fulfilled') setHistory(hist.value.data);
  }, [token]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ─── Toggle task completion (checkbox) ────────────────────────────────────
  const handleToggle = async (taskId) => {
    setToggling(t => ({ ...t, [taskId]: true }));
    try {
      const res = await axios.patch(`${API}/tasks/${taskId}/toggle`, {}, { headers: H });
      const { task: updated, overall_progress } = res.data;
      // Update task in local state
      setTasks(prev => prev.map(t =>
        t._id === taskId ? { ...t, status: updated.status, progress_percentage: updated.progress_percentage } : t
      ));
      // Update project ring in local state
      setProjects(prev => prev.map(p => {
        const pid = updated.project_id?._id || updated.project_id;
        return String(p._id) === String(pid) ? { ...p, overall_progress } : p;
      }));
    } catch (e) { console.error(e); await fetchAll(); }
    setToggling(t => ({ ...t, [taskId]: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSubmitMsg('');
    if (!file || !selTask) { setSubmitMsg('Please select a task and file.'); return; }
    try {
      const fd = new FormData();
      fd.append('file', file); fd.append('task_id', selTask); fd.append('remarks', remarks);
      await axios.post(`${API}/submissions`, fd, { headers: { ...H, 'Content-Type': 'multipart/form-data' } });
      setSubmitMsg('✅ Submitted!'); setFile(null); setRemarks(''); setSelTask('');
      fetchAll();
    } catch { setSubmitMsg('❌ Submission failed.'); }
  };

  const logout = () => { localStorage.clear(); navigate('/login'); };
  const navTo = (t) => { setTab(t); setSidebarOpen(false); };

  // Group tasks by project_id
  const tasksByProject = projects.map(p => ({
    project: p,
    tasks: tasks.filter(t => {
      const tid = t.project_id?._id || t.project_id;
      return String(tid) === String(p._id);
    })
  })).filter(g => g.tasks.length > 0);

  const upcomingAssign = assignments.filter(a => getDaysLeft(a.due_date) >= 0);
  const overdueAssign  = assignments.filter(a => getDaysLeft(a.due_date) < 0);

  const navItems = [
    ['overview','Dashboard',<LayoutDashboard size={18}/>],
    ['checklist','Task Checklist',<ClipboardList size={18}/>],
    ['projects','My Projects',<FolderKanban size={18}/>],
    ['assignments','Assignments',<ClipboardList size={18}/>],
    ['submit','Submit Work',<UploadCloud size={18}/>],
    ['history','My Activity',<Activity size={18}/>],
    ['announcements','Announcements',<Megaphone size={18}/>],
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
          {navItems.map(([t, l, ic]) => (
            <a key={t} href="#" className={`nav-link ${tab===t?'active':''}`}
              onClick={e => { e.preventDefault(); navTo(t); }}>
              {ic} {l}
              {t==='assignments' && overdueAssign.length > 0 &&
                <span style={{marginLeft:'auto',background:'#ef4444',color:'#fff',borderRadius:'9999px',fontSize:'0.65rem',padding:'0.1rem 0.4rem',fontWeight:700}}>
                  {overdueAssign.length}
                </span>
              }
            </a>
          ))}
        </nav>
        <div style={{marginTop:'auto'}}>
          <div style={{padding:'0.75rem',background:'rgba(255,255,255,0.05)',borderRadius:'8px',marginBottom:'0.75rem',fontSize:'0.8rem'}}>
            <p style={{color:'var(--text-muted)'}}>Student</p>
            <p style={{fontWeight:600}}>{user?.name}</p>
            <p style={{color:'var(--text-muted)',fontSize:'0.7rem',wordBreak:'break-all'}}>{user?.email}</p>
          </div>
          <button className="btn-secondary" style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:'0.5rem'}} onClick={logout}>
            <LogOut size={16}/> Logout
          </button>
        </div>
      </div>

      <div className="main-content">

        {/* ── OVERVIEW ── */}
        {tab==='overview' && (
          <>
            <div className="dashboard-header">
              <div className="header-title">
                <h2>Hello, {user?.name?.split(' ')[0]} 👋</h2>
                <p>Tick off tasks to track your project progress.</p>
              </div>
            </div>

            <div className="stats-grid">
              {[
                {label:'Projects',      value:projects.length,   color:'#818cf8'},
                {label:'Tasks Done',    value:tasks.filter(t=>t.status==='Completed').length, color:'#6ee7b7'},
                {label:'Remaining',     value:tasks.filter(t=>t.status!=='Completed').length, color:'#fcd34d'},
                {label:'Assignments',   value:upcomingAssign.length, color:'#93c5fd'},
              ].map(s=>(
                <div key={s.label} className="glass-panel stat-card">
                  <p style={{fontSize:'2rem',fontWeight:700,color:s.color}}>{s.value}</p>
                  <p style={{fontSize:'0.78rem',color:'var(--text-muted)',marginTop:'0.25rem'}}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Exam banner */}
            {announcements.filter(a=>a.category==='Exam').length > 0 && (
              <div className="alert alert-error" style={{display:'flex',gap:'0.5rem',alignItems:'flex-start',marginBottom:'1.5rem'}}>
                <AlertTriangle size={18} style={{flexShrink:0,marginTop:2}}/>
                <span><strong>Upcoming Exam:</strong> {announcements.find(a=>a.category==='Exam')?.title}</span>
              </div>
            )}

            {/* Project rings */}
            <h3 style={{marginBottom:'1rem'}}>Project Progress</h3>
            <div className="rings-grid" style={{marginBottom:'2rem'}}>
              {projects.length===0
                ? <p style={{color:'var(--text-muted)'}}>No projects assigned yet.</p>
                : projects.map(p=>(
                    <div key={p._id} className="glass-panel" style={{padding:'1.25rem',textAlign:'center',cursor:'pointer'}}
                      onClick={()=>navTo('checklist')}>
                      <CircularProgress pct={Math.round(p.overall_progress)} size={84}/>
                      <p style={{marginTop:'0.6rem',fontWeight:600,fontSize:'0.85rem'}}>{p.title}</p>
                      <span className={`badge ${p.status==='Completed'?'badge-completed':p.status==='In Progress'?'badge-progress':p.status==='Overdue'?'badge-danger':'badge-pending'}`}>
                        {p.status}
                      </span>
                    </div>
                  ))
              }
            </div>
          </>
        )}

        {/* ── TASK CHECKLIST ── */}
        {tab==='checklist' && (
          <>
            <div className="dashboard-header">
              <div className="header-title">
                <h2>Task Checklist</h2>
                <p>Tick tasks to mark them done — progress updates automatically.</p>
              </div>
            </div>

            {tasksByProject.length === 0
              ? <p style={{color:'var(--text-muted)'}}>No tasks assigned yet.</p>
              : tasksByProject.map(({ project: p, tasks: ptasks }) => {
                  const done   = ptasks.filter(t => t.status === 'Completed').length;
                  const total  = ptasks.length;
                  const pct    = total > 0 ? Math.round((done / total) * 100) : 0;

                  return (
                    <div key={p._id} className="glass-panel" style={{marginBottom:'1.5rem',padding:'1.75rem',animation:'fadeIn 0.3s ease'}}>
                      {/* Project header */}
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.25rem',flexWrap:'wrap',gap:'1rem'}}>
                        <div>
                          <h3 style={{fontSize:'1.125rem',marginBottom:'0.25rem'}}>{p.title}</h3>
                          <p style={{fontSize:'0.8rem',color:'var(--text-muted)',margin:0}}>
                            {done} of {total} tasks completed
                          </p>
                        </div>
                        <CircularProgress pct={pct} size={76}/>
                      </div>

                      {/* Progress bar */}
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.8rem',marginBottom:'4px'}}>
                        <span style={{color:'var(--text-muted)'}}>Overall Progress</span>
                        <span style={{color:'var(--primary)',fontWeight:700}}>{pct}%</span>
                      </div>
                      <div className="progress-bar-container" style={{marginBottom:'1.5rem',marginTop:'4px'}}>
                        <div className="progress-bar" style={{
                          width:`${pct}%`,
                          background: pct>=100?'#10B981':pct>=60?'#4F46E5':'#F59E0B'
                        }}/>
                      </div>

                      {/* Checklist items */}
                      <div style={{display:'flex',flexDirection:'column',gap:'0.6rem'}}>
                        {ptasks.map(t => {
                          const done = t.status === 'Completed';
                          const days = getDaysLeft(t.deadline);
                          const isLoading = toggling[t._id];

                          return (
                            <label key={t._id} htmlFor={`task-${t._id}`} style={{
                              display:'flex', alignItems:'flex-start', gap:'0.875rem',
                              padding:'0.875rem 1rem', borderRadius:'10px', cursor: isLoading ? 'wait' : 'pointer',
                              background: done ? 'rgba(16,185,129,0.06)' : 'rgba(255,255,255,0.03)',
                              border: `1px solid ${done ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.07)'}`,
                              transition:'all 0.2s ease',
                              opacity: isLoading ? 0.6 : 1,
                            }}>
                              {/* Custom checkbox */}
                              <div style={{position:'relative',flexShrink:0,marginTop:'2px'}}>
                                <input
                                  type="checkbox"
                                  id={`task-${t._id}`}
                                  checked={done}
                                  disabled={isLoading}
                                  onChange={() => handleToggle(t._id)}
                                  style={{position:'absolute',opacity:0,width:0,height:0}}
                                />
                                <div style={{
                                  width:20, height:20, borderRadius:6, border:'2px solid',
                                  borderColor: done ? '#10B981' : 'rgba(255,255,255,0.25)',
                                  background: done ? '#10B981' : 'transparent',
                                  display:'flex', alignItems:'center', justifyContent:'center',
                                  transition:'all 0.2s ease',
                                  boxShadow: done ? '0 0 8px rgba(16,185,129,0.4)' : 'none',
                                }}>
                                  {done && <svg width="11" height="8" viewBox="0 0 11 8" fill="none"><path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                                </div>
                              </div>

                              {/* Task info */}
                              <div style={{flex:1,minWidth:0}}>
                                <p style={{
                                  fontWeight:600, fontSize:'0.9rem', marginBottom:'0.2rem',
                                  textDecoration: done ? 'line-through' : 'none',
                                  color: done ? 'var(--text-muted)' : 'var(--text-main)',
                                }}>
                                  {t.title}
                                </p>
                                {t.description && (
                                  <p style={{fontSize:'0.78rem',color:'var(--text-muted)',marginBottom:'0.3rem',lineHeight:1.4}}>
                                    {t.description}
                                  </p>
                                )}
                                <p style={{fontSize:'0.75rem',display:'flex',alignItems:'center',gap:'0.3rem',
                                  color: days < 0 ? '#fca5a5' : days <= 2 ? '#fcd34d' : 'var(--text-muted)'}}>
                                  <Clock size={11}/>
                                  {days < 0 ? `Overdue by ${Math.abs(days)}d` : days === 0 ? 'Due today' : `Due in ${days}d`}
                                </p>
                              </div>

                              {/* Status tag */}
                              <span className={`badge ${done?'badge-completed':days<0?'badge-danger':'badge-pending'}`} style={{flexShrink:0,alignSelf:'center'}}>
                                {done ? 'Done' : days < 0 ? 'Overdue' : 'Pending'}
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      {/* All done banner */}
                      {done === total && (
                        <div style={{marginTop:'1rem',display:'flex',alignItems:'center',gap:'0.5rem',color:'#6ee7b7',fontSize:'0.875rem',fontWeight:600}}>
                          <CheckCircle2 size={18}/> All tasks complete — great work! 🎉
                        </div>
                      )}
                    </div>
                  );
                })
            }
          </>
        )}

        {/* ── MY PROJECTS ── */}
        {tab==='projects' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>My Projects</h2><p>Click a project ring to jump to its checklist.</p></div>
            </div>
            <div className="card-grid">
              {projects.length===0
                ? <p style={{color:'var(--text-muted)'}}>No projects assigned.</p>
                : projects.map(p => {
                    const days = getDaysLeft(p.deadline);
                    const ptasks = tasks.filter(t => String(t.project_id?._id||t.project_id) === String(p._id));
                    const done = ptasks.filter(t=>t.status==='Completed').length;
                    return (
                      <div key={p._id} className="glass-panel data-card" style={{cursor:'pointer'}} onClick={()=>navTo('checklist')}>
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:'0.75rem'}}>
                          <h3 style={{fontSize:'1rem'}}>{p.title}</h3>
                          <span className={`badge ${p.status==='Completed'?'badge-completed':p.status==='In Progress'?'badge-progress':p.status==='Overdue'?'badge-danger':'badge-pending'}`}>{p.status}</span>
                        </div>
                        <div style={{textAlign:'center',margin:'0.75rem 0'}}>
                          <CircularProgress pct={Math.round(p.overall_progress)} size={90}/>
                        </div>
                        <p style={{fontSize:'0.8rem',color:'var(--text-muted)',marginTop:'0.5rem'}}>
                          {done}/{ptasks.length} tasks completed
                        </p>
                        <p style={{fontSize:'0.8rem',color:days<3?'#fca5a5':'var(--text-muted)',display:'flex',alignItems:'center',gap:'0.3rem',marginTop:'0.25rem'}}>
                          <Clock size={11}/>
                          {days<0?`Overdue by ${Math.abs(days)}d`:days===0?'Due today':`${days} days left`}
                        </p>
                      </div>
                    );
                  })
              }
            </div>
          </>
        )}

        {/* ── ASSIGNMENTS ── */}
        {tab==='assignments' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>Assignments</h2><p>Your upcoming and overdue work.</p></div>
            </div>
            {overdueAssign.length>0 && (
              <div className="alert alert-error" style={{marginBottom:'1.5rem',display:'flex',gap:'0.5rem'}}>
                <AlertTriangle size={17} style={{flexShrink:0}}/> {overdueAssign.length} overdue assignment(s)!
              </div>
            )}
            <h3 style={{marginBottom:'1rem'}}>Upcoming</h3>
            <div className="card-grid" style={{marginBottom:'2rem'}}>
              {upcomingAssign.length===0 ? <p style={{color:'var(--text-muted)'}}>None.</p>
                : upcomingAssign.map(a=>{
                    const d=getDaysLeft(a.due_date);
                    return (
                      <div key={a._id} className="glass-panel data-card" style={{borderLeft:`4px solid ${d<=2?'#ef4444':'#4F46E5'}`}}>
                        <h3 style={{fontSize:'1rem',marginBottom:'0.4rem'}}>{a.title}</h3>
                        <p style={{fontSize:'0.82rem',color:'var(--text-muted)',marginBottom:'0.5rem'}}>{a.description?.substring(0,90)}…</p>
                        <p style={{fontSize:'0.8rem',color:d<=2?'#fca5a5':'var(--text-muted)',display:'flex',alignItems:'center',gap:'0.3rem'}}>
                          <Clock size={11}/> {d===0?'Due today!':d===1?'Due tomorrow':`${d} days left`}
                        </p>
                        <p style={{fontSize:'0.75rem',color:'var(--text-muted)',marginTop:'0.25rem'}}>Max: {a.max_marks} marks</p>
                        <button className="btn-primary" style={{marginTop:'0.75rem',fontSize:'0.78rem',padding:'0.4rem',display:'flex',gap:'0.3rem',justifyContent:'center',alignItems:'center'}}
                          onClick={()=>navTo('submit')}><UploadCloud size={13}/> Submit</button>
                      </div>
                    );
                  })
              }
            </div>
            <h3 style={{marginBottom:'1rem',color:'#fca5a5'}}>Overdue</h3>
            <div className="card-grid">
              {overdueAssign.length===0 ? <p style={{color:'var(--text-muted)'}}>None.</p>
                : overdueAssign.map(a=>(
                    <div key={a._id} className="glass-panel data-card" style={{borderLeft:'4px solid #ef4444'}}>
                      <h3 style={{fontSize:'1rem',marginBottom:'0.4rem'}}>{a.title}</h3>
                      <p style={{fontSize:'0.8rem',color:'#fca5a5'}}>Was due: {new Date(a.due_date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</p>
                    </div>
                  ))
              }
            </div>
          </>
        )}

        {/* ── SUBMIT WORK ── */}
        {tab==='submit' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>Submit Work</h2><p>Upload your files for any task.</p></div>
            </div>
            <div className="glass-panel" style={{padding:'2rem',maxWidth:'600px'}}>
              {submitMsg && <div className={`alert ${submitMsg.startsWith('✅')?'alert-success':'alert-error'}`} style={{marginBottom:'1.5rem'}}>{submitMsg}</div>}
              <form onSubmit={handleSubmit}>
                <div className="input-group">
                  <label>Select Task</label>
                  <select className="input-field" value={selTask} onChange={e=>setSelTask(e.target.value)} required>
                    <option value="">— Choose —</option>
                    {tasks.filter(t=>t.status!=='Completed').map(t=>(
                      <option key={t._id} value={t._id}>{t.title} ({t.project_id?.title || ''})</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>File</label>
                  <input type="file" className="input-field" style={{padding:'0.5rem'}} onChange={e=>setFile(e.target.files[0])} required/>
                </div>
                <div className="input-group">
                  <label>Remarks (optional)</label>
                  <textarea className="input-field" rows={3} value={remarks} onChange={e=>setRemarks(e.target.value)} style={{resize:'vertical'}}/>
                </div>
                <button type="submit" className="btn-primary" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:'0.5rem'}}>
                  <UploadCloud size={18}/> Submit Work
                </button>
              </form>
            </div>
          </>
        )}

        {/* ── MY ACTIVITY ── */}
        {tab==='history' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>My Activity</h2><p>Your task completion history.</p></div>
            </div>
            <div className="glass-panel" style={{padding:'1.5rem'}}>
              <ActivityFeed logs={history} maxHeight="600px"/>
            </div>
          </>
        )}

        {/* ── ANNOUNCEMENTS ── */}
        {tab==='announcements' && (
          <>
            <div className="dashboard-header">
              <div className="header-title"><h2>College Announcements</h2></div>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
              {announcements.length===0 ? <p style={{color:'var(--text-muted)'}}>Nothing posted yet.</p>
                : announcements.map(a=>{
                    const c=catColors[a.category]||catColors.General;
                    return (
                      <div key={a._id} className="glass-panel" style={{padding:'1.5rem',borderLeft:`4px solid ${c.border}`}}>
                        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'0.5rem',flexWrap:'wrap',gap:'0.5rem'}}>
                          <h4>{a.title}</h4>
                          <span style={{background:c.bg,color:c.color,border:`1px solid ${c.border}`,padding:'0.2rem 0.6rem',borderRadius:'9999px',fontSize:'0.7rem',fontWeight:600}}>{a.category}</span>
                        </div>
                        <p style={{color:'var(--text-muted)',fontSize:'0.9rem'}}>{a.content}</p>
                        <p style={{fontSize:'0.72rem',color:'var(--text-muted)',marginTop:'0.75rem'}}>
                          {new Date(a.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
                        </p>
                      </div>
                    );
                  })
              }
            </div>
          </>
        )}
      </div>
    </div>
  );
}
