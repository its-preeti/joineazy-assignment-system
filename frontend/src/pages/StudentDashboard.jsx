import { useEffect, useState } from "react";
import {
  Users, BookOpen, Plus, Trash2, LogOut, CheckCircle,
  Clock, ExternalLink, RefreshCw, X, UsersRound,
  Mail, CalendarDays, ShieldCheck, LayoutDashboard,
  AlertCircle, Sparkles
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [memberCount, setMemberCount] = useState("1");
  const [memberEmails, setMemberEmails] = useState([]);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmItem, setConfirmItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const notify = (msg, error = false) => {
    setMessage(msg);
    setIsError(error);
  };

  const loadData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [g, a] = await Promise.all([
        api.get("/groups/my-groups"),
        api.get("/assignments")
      ]);
      setGroups(Array.isArray(g.data) ? g.data : g.data.groups || []);
      setAssignments(Array.isArray(a.data) ? a.data : a.data.assignments || []);
    } catch (e) {
      notify(e.response?.data?.message || "Unable to load dashboard.", true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const completed = assignments.filter(a => a.is_submitted);
  const pending = assignments.filter(a => !a.is_submitted);

  const createGroup = async e => {
    e.preventDefault();
    const emails = memberEmails.map(email => email.trim().toLowerCase());

    if (!groupName.trim()) return notify("Please enter a group name.", true);
    if (emails.some(email => !email)) return notify("Please enter all member emails.", true);
    if (new Set(emails).size !== emails.length) return notify("Duplicate emails are not allowed.", true);

    try {
      setBusy(true);
      await api.post("/groups", {
        group_name: groupName.trim(),
        member_emails: emails
      });
      setGroupName("");
      setMemberCount("1");
      setMemberEmails([]);
      notify("Your group has been created successfully!");
      await loadData();
    } catch (e) {
      notify(e.response?.data?.message || "Unable to create group.", true);
    } finally {
      setBusy(false);
    }
  };

  const changeCount = value => {
    const count = Number(value);
    setMemberCount(value);
    setMemberEmails(current =>
      Array.from({ length: count - 1 }, (_, i) => current[i] || "")
    );
  };

  const deleteGroup = async () => {
    if (!deleteItem) return;
    try {
      setBusy(true);
      await api.delete(`/groups/${deleteItem.id}`);
      setDeleteItem(null);
      notify("Group deleted successfully!");
      await loadData();
    } catch (e) {
      notify(e.response?.data?.message || "Unable to delete group.", true);
    } finally {
      setBusy(false);
    }
  };

  const confirmSubmission = async () => {
    if (!confirmItem) return;
    try {
      setBusy(true);
      await api.post("/submissions/confirm", {
        assignment_id: confirmItem.id,
        group_id: confirmItem.group_id,
        confirmation: true
      });
      setConfirmItem(null);
      notify("Submission confirmed successfully!");
      await loadData();
    } catch (e) {
      notify(e.response?.data?.message || "Unable to confirm submission.", true);
    } finally {
      setBusy(false);
    }
  };

  const formatDate = date => {
    if (!date) return "Not specified";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Not specified";
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit", month: "short", year: "numeric"
    });
  };

  if (loading) return (
    <div className="loading-screen">
      <RefreshCw className="spin" size={25} />
      <h3>Loading your dashboard</h3>
      <p>Please wait a moment...</p>
      <style>{`
        .loading-screen{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#080d1b;color:white;font-family:Arial}
        .loading-screen p{color:#8792a8}
        .spin{animation:spin 1s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}
      `}</style>
    </div>
  );

  return (
    <div className="dashboard">
      <style>{`
        *{box-sizing:border-box}
        body{margin:0;background:#080d1b;color:#e5e7eb;font-family:Inter,Arial,sans-serif}
        button,input,select{font:inherit}
        button{cursor:pointer}
        .dashboard{min-height:100vh;width:100%;overflow-x:hidden;background:#080d1b}
        .navbar{min-height:68px;padding:11px 5%;background:#10182b;border-bottom:1px solid #26334e;display:flex;align-items:center;justify-content:space-between;gap:15px;position:sticky;top:0;z-index:10}
        .brand{display:flex;align-items:center;gap:10px;color:white;font-size:20px;font-weight:800;letter-spacing:-.5px;flex-shrink:0}
        .brand span{color:#a99aff}
        .brand-icon{width:37px;height:37px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#806bff,#5844cf);color:white}
        .navright{display:flex;align-items:center;gap:13px;min-width:0}
        .user-avatar{width:37px;height:37px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;color:#c5bbff;background:#30265d;font-size:14px;font-weight:700;border:1px solid #51418e}
        .user-info{min-width:0}
        .user-info strong{display:block;color:#f1f3f9;font-size:13px;max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .user-info small{display:block;color:#8792a8;font-size:11px;margin-top:4px}
        button{border:0;border-radius:8px;padding:10px 14px;background:#6955e8;color:white;font-weight:650;display:inline-flex;align-items:center;justify-content:center;gap:7px;transition:.2s;font-size:12px}
        button:hover:not(:disabled){filter:brightness(1.15);transform:translateY(-1px)}
        button:disabled{opacity:.55;cursor:not-allowed}
        .logout{background:#202c43;border:1px solid #34415b;color:#cbd5e1;white-space:nowrap}
        .refresh{background:#17243b;border:1px solid #34415b;color:#c5d0e3;white-space:nowrap}
        .main{width:100%;max-width:1180px;margin:auto;padding:30px 22px 55px}
        .welcome{display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:25px}
        .eyebrow{display:flex;align-items:center;gap:7px;font-size:10px;letter-spacing:2px;color:#a99aff;font-weight:800}
        .welcome h1{color:#fff;font-size:27px;letter-spacing:-.8px;margin:9px 0 7px;overflow-wrap:anywhere}
        .welcome p{color:#929db1;margin:0;font-size:13px;line-height:1.5}
        .message{padding:12px 14px;margin-bottom:20px;border-radius:9px;background:#153b2d;border:1px solid #246347;color:#75e2a7;display:flex;align-items:center;gap:9px;font-size:12px;overflow-wrap:anywhere}
        .message.error{background:#48232b;border-color:#713340;color:#ff9ba4}
        .message button{margin-left:auto;padding:3px;background:transparent;color:inherit;flex-shrink:0}
        .stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:34px}
        .stat{background:linear-gradient(145deg,#141f35,#101a2d);border:1px solid #263550;border-radius:12px;padding:17px;display:flex;align-items:center;gap:13px;min-width:0}
        .stat-icon{width:42px;height:42px;flex-shrink:0;border-radius:11px;display:grid;place-items:center}
        .purple{background:#30265d;color:#b5a8ff}
        .blue{background:#173b63;color:#7ebaff}
        .green{background:#174b39;color:#65dfa0}
        .orange{background:#58391f;color:#ffc078}
        .stat p{color:#9ca8bb;font-size:11px;margin:0 0 5px}
        .stat h2{margin:0;color:white;font-size:24px;font-weight:750}
        .section{margin-bottom:32px}
        .section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:15px}
        .section-head h2{margin:0 0 5px;color:white;font-size:19px}
        .section-sub{color:#8f9bb0;margin:0;font-size:12px;line-height:1.5}
        .section-count{background:#1c2540;border:1px solid #343c5e;padding:6px 10px;border-radius:20px;color:#b8abff;font-size:11px;white-space:nowrap}
        .management{max-width:680px}
        .panel{padding:20px;background:#111b30;border:1px solid #263550;border-radius:12px}
        .panel-title{display:flex;align-items:center;gap:11px;margin-bottom:17px}
        .small-icon{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;flex-shrink:0}
        .panel-title h3{margin:0;color:white;font-size:15px}
        .panel-title p{margin:4px 0 0;color:#8290a8;font-size:11px}
        label{display:block;color:#c3cada;font-size:12px;font-weight:600;margin:13px 0 7px}
        input,select{width:100%;height:41px;padding:0 12px;color:white;background:#0b1426;border:1px solid #34415b;border-radius:8px;outline:none;font-size:12px;min-width:0}
        input::placeholder{color:#64748b}
        input:focus,select:focus{border-color:#8270ff;box-shadow:0 0 0 3px #6955e81a}
        select option{background:#111b30}
        .owner{font-size:11px;color:#65dfa0;background:#174b39;border:1px solid #286548;padding:9px 11px;border-radius:8px;display:inline-flex;gap:7px;align-items:center;margin-top:13px;line-height:1.5}
        .member-field{position:relative}
        .member-field .field-icon{position:absolute;left:12px;top:37px;color:#8292aa}
        .member-field input{padding-left:36px}
        .full{width:100%;margin-top:17px;height:42px;background:linear-gradient(100deg,#705be9,#5944c9)}
        .hint{font-size:11px;line-height:1.6;color:#8290a8;margin:11px 0 0}
        .group-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
        .group-card{background:#111b30;border:1px solid #263550;border-radius:10px;padding:12px;min-width:0}
        .group-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
        .group-card .small-icon{width:31px;height:31px;border-radius:8px}
        .role-tag{font-size:10px;color:#b6aaff;background:#29234b;border:1px solid #463b79;padding:5px 8px;border-radius:20px;white-space:nowrap}
        .group-card h3{color:white;margin:10px 0 7px;font-size:14px;overflow-wrap:anywhere}
        .muted{font-size:11px;color:#96a2b7;display:flex;align-items:center;gap:6px}
        .progress{height:5px;background:#26334e;border-radius:10px;overflow:hidden;margin:9px 0}
        .progress div{height:100%;background:linear-gradient(90deg,#6754df,#a18fff);border-radius:10px}
        .delete{width:100%;background:#40232f;border:1px solid #653442;color:#ff9ba4;margin-top:5px;padding:7px;font-size:10px}
        .assignment-list{display:grid;gap:11px}
        .assignment{background:#111b30;border:1px solid #263550;border-radius:11px;padding:17px;display:flex;align-items:center;justify-content:space-between;gap:18px;min-width:0}
        .assignment-content{min-width:0;flex:1}
        .assignment h3{color:white;margin:0 0 8px;display:flex;gap:8px;align-items:center;font-size:14px;overflow-wrap:anywhere}
        .assignment h3 svg{color:#a99aff;flex-shrink:0}
        .assignment-description{font-size:12px;color:#929db1;line-height:1.6;margin:0 0 10px;overflow-wrap:anywhere}
        .meta{font-size:11px;color:#a8b3c7;display:flex;gap:13px;flex-wrap:wrap}
        .meta span{display:flex;align-items:center;gap:5px}
        .status{display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:700;color:#65dfa0;background:#174b39;padding:6px 9px;border-radius:20px;margin-top:11px}
        .status.pending{color:#ffc078;background:#58391f}
        .actions{display:flex;flex-direction:column;gap:8px;min-width:155px;flex-shrink:0}
        .actions a{display:flex;justify-content:center;align-items:center;gap:7px;background:#173b63;border:1px solid #28527c;color:#9bc8ff;padding:10px;border-radius:8px;text-decoration:none;font-size:11px;font-weight:600}
        .confirm{background:#286c4e}
        .empty{text-align:center;padding:32px 15px;border:1px dashed #34415b;border-radius:11px;color:#9ca3af;background:#10192a}
        .empty-icon{width:48px;height:48px;border-radius:14px;background:#1e2942;color:#a99aff;display:grid;place-items:center;margin:0 auto 12px}
        .empty h3{font-size:14px;color:#dce3ef;margin:0 0 6px}
        .empty p{font-size:11px;margin:0;color:#8792a8;line-height:1.5}
        .modal-bg{position:fixed;inset:0;background:#000b;backdrop-filter:blur(5px);display:grid;place-items:center;padding:15px;z-index:30}
        .modal{width:100%;max-width:400px;padding:24px;background:#142039;border:1px solid #35415a;border-radius:15px;text-align:center;box-shadow:0 20px 70px #0008}
        .modal-icon{width:48px;height:48px;margin:0 auto 13px;border-radius:14px;background:#30265d;color:#b5a8ff;display:grid;place-items:center}
        .modal h2{color:white;font-size:18px;margin:0 0 9px}
        .modal p{color:#aeb8c9;line-height:1.7;font-size:12px;margin:0;overflow-wrap:anywhere}
        .modal-actions{display:flex;gap:10px;margin-top:21px}
        .modal-actions button{flex:1}
        .cancel{background:#29364f;color:#d3dbea}
        .danger{background:#c43e50}
        .footer{text-align:center;padding:17px 10px;border-top:1px solid #202c43;color:#64748b;font-size:10px}
        .spin{animation:spin 1s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}

        /* TABLET */
        @media(max-width:850px){
          .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
          .group-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
          .main{padding-left:18px;padding-right:18px}
        }

        /* MOBILE */
        @media(max-width:600px){
          .navbar{padding:10px 12px;min-height:60px;gap:7px}
          .brand{font-size:16px;gap:6px}
          .brand-icon{width:31px;height:31px}
          .navright{gap:7px}
          .user-avatar{width:30px;height:30px;font-size:12px}
          .user-info strong{max-width:85px;font-size:11px}
          .user-info small{font-size:9px}
          .logout{padding:8px;font-size:0;gap:0;width:34px;height:34px}
          .logout svg{width:15px;height:15px}
          .main{padding:20px 12px 35px}
          .welcome{align-items:flex-start;gap:8px}
          .welcome h1{font-size:21px;line-height:1.3}
          .welcome p{font-size:11px}
          .refresh{padding:8px;font-size:10px;gap:5px}
          .stats{gap:9px;margin-bottom:26px}
          .stat{padding:11px;gap:8px}
          .stat-icon{width:32px;height:32px}
          .stat-icon svg{width:17px;height:17px}
          .stat p{font-size:10px;line-height:1.4}
          .stat h2{font-size:20px}
          .section{margin-bottom:27px}
          .section-head h2{font-size:16px}
          .section-sub{font-size:10px}
          .section-count{font-size:9px;padding:5px 7px}
          .management{max-width:100%}
          .panel{padding:14px}
          .group-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
          .group-card{padding:10px}
          .group-card h3{font-size:12px}
          .assignment{flex-direction:column;align-items:stretch;gap:13px;padding:14px}
          .actions{width:100%;min-width:0}
          .actions a,.actions button{width:100%;min-height:38px}
          .modal{padding:20px}
          .footer{font-size:9px}
        }

        /* SMALL MOBILE */
        @media(max-width:380px){
          .brand{font-size:14px}
          .navright{gap:5px}
          .user-info strong{max-width:65px}
          .user-info small{font-size:8px}
          .logout{width:31px;height:31px;padding:6px}
          .welcome h1{font-size:18px}
          .welcome p{font-size:10px}
          .refresh{font-size:9px;padding:7px}
          .stats{gap:7px}
          .stat{padding:9px;gap:6px}
          .stat h2{font-size:18px}
          .stat p{font-size:9px}
          .group-grid{grid-template-columns:1fr}
          .section-head{align-items:flex-start}
        }

        @media(max-width:320px){
          .navbar{padding:8px}
          .brand{font-size:13px}
          .user-info{display:none}
          .main{padding-left:9px;padding-right:9px}
        }
      `}</style>

      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">J</div>
          Join<span>Eazy</span>
        </div>
        <div className="navright">
          <div className="user-avatar">
            {(user?.name || "S").charAt(0).toUpperCase()}
          </div>
          <div className="user-info">
            <strong>{user?.name || "Student"}</strong>
            <small>Student Portal</small>
          </div>
          <button className="logout" onClick={() => { logout(); navigate("/login"); }}>
            <LogOut size={14} />
            <span className="logout-text">Logout</span>
          </button>
        </div>
      </header>

      <main className="main">
        <div className="welcome">
          <div>
            <div className="eyebrow"><LayoutDashboard size={13} /> STUDENT DASHBOARD</div>
            <h1>Welcome, {user?.name || "Student"}! 👋</h1>
            <p>Manage your groups, stay on top of assignments and track your progress.</p>
          </div>
          <button className="refresh" onClick={() => loadData(true)} disabled={refreshing}>
            <RefreshCw size={14} className={refreshing ? "spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {message && (
          <div className={`message ${isError ? "error" : ""}`}>
            {isError ? <AlertCircle size={17} /> : <CheckCircle size={17} />}
            <span>{message}</span>
            <button onClick={() => setMessage("")}><X size={16} /></button>
          </div>
        )}

        <section className="stats">
          <div className="stat"><div className="stat-icon purple"><Users size={20} /></div><div><p>Total Groups</p><h2>{groups.length}</h2></div></div>
          <div className="stat"><div className="stat-icon blue"><BookOpen size={20} /></div><div><p>Total Assignments</p><h2>{assignments.length}</h2></div></div>
          <div className="stat"><div className="stat-icon green"><CheckCircle size={20} /></div><div><p>Completed</p><h2>{completed.length}</h2></div></div>
          <div className="stat"><div className="stat-icon orange"><Clock size={20} /></div><div><p>Pending</p><h2>{pending.length}</h2></div></div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <h2>Group Management</h2>
              <p className="section-sub">Create your team and invite registered students.</p>
            </div>
          </div>
          <div className="management">
            <div className="panel">
              <div className="panel-title">
                <div className="small-icon purple"><UsersRound size={19} /></div>
                <div><h3>Create New Group</h3><p>Build your team in a few simple steps.</p></div>
              </div>
              <form onSubmit={createGroup}>
                <label>Group Name</label>
                <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="e.g. Team Alpha" required />
                <label>Total Members (Including You)</label>
                <select value={memberCount} onChange={e => changeCount(e.target.value)}>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} Member{n > 1 ? "s" : ""}</option>)}
                </select>
                <div className="owner"><ShieldCheck size={14} /> You will automatically be included as Member 1.</div>
                {memberEmails.map((email,index) => (
                  <div className="member-field" key={index}>
                    <label>Member {index + 2} Email</label>
                    <Mail className="field-icon" size={16} />
                    <input type="email" placeholder={`Member ${index + 2} registered email`} value={email} onChange={e => {
                      const updated = [...memberEmails];
                      updated[index] = e.target.value;
                      setMemberEmails(updated);
                    }} required />
                  </div>
                ))}
                <button className="full" type="submit" disabled={busy}>
                  <Plus size={16} /> {busy ? "Creating Group..." : "Create Group"}
                </button>
                <p className="hint">Maximum 5 members including you. All members must already be registered.</p>
              </form>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div><h2>My Groups</h2><p className="section-sub">All groups you have created or joined.</p></div>
            <span className="section-count">{groups.length} Groups</span>
          </div>
          {groups.length === 0 ? (
            <div className="empty">
              <div className="empty-icon"><Users size={23} /></div>
              <h3>No groups yet</h3>
              <p>Create your first group to get started.</p>
            </div>
          ) : (
            <div className="group-grid">
              {groups.map(g => {
                const isOwner = Number(g.created_by) === Number(user?.id);
                const members = Number(g.member_count || 1);
                return (
                  <div className="group-card" key={g.id}>
                    <div className="group-top">
                      <div className="small-icon purple"><Users size={17} /></div>
                      <span className="role-tag">{isOwner ? "Owner" : "Member"}</span>
                    </div>
                    <h3>{g.group_name}</h3>
                    <div className="muted"><Users size={13} /> {members} / 5 Members</div>
                    <div className="progress"><div style={{ width: `${Math.min(members / 5 * 100, 100)}%` }} /></div>
                    {isOwner && <button className="delete" onClick={() => setDeleteItem(g)}><Trash2 size={13} /> Delete Group</button>}
                  </div>
                );
              })}
            </div>
          )}
        </section>
                <section className="section">
          <div className="section-head">
            <div><h2>My Assignments</h2><p className="section-sub">Assignments allocated to your groups.</p></div>
            <span className="section-count">{assignments.length} Assignments</span>
          </div>
          {assignments.length === 0 ? (
            <div className="empty">
              <div className="empty-icon"><BookOpen size={23} /></div>
              <h3>No assignments available</h3>
              <p>New assignments will appear here when assigned by your professor.</p>
            </div>
          ) : (
            <div className="assignment-list">
              {assignments.map(a => (
                <div className="assignment" key={`${a.id}-${a.group_id}`}>
                  <div className="assignment-content">
                    <h3><BookOpen size={17} /> {a.title}</h3>
                    <p className="assignment-description">{a.description || "No description provided."}</p>
                    <div className="meta">
                      <span><Users size={13} /> {a.group_name || "Your Group"}</span>
                      {a.due_date && <span><CalendarDays size={13} /> Due: {formatDate(a.due_date)}</span>}
                    </div>
                    <div className={`status ${a.is_submitted ? "" : "pending"}`}>
                      {a.is_submitted
                        ? <><CheckCircle size={12} /> Submitted</>
                        : <><Clock size={12} /> Pending Submission</>}
                    </div>
                  </div>
                  <div className="actions">
                    {a.onedrive_link && (
                      <a href={a.onedrive_link} target="_blank" rel="noreferrer">
                        Open Assignment <ExternalLink size={13} />
                      </a>
                    )}
                    {!a.is_submitted && (
                      <button className="confirm" onClick={() => setConfirmItem(a)}>
                        <CheckCircle size={14} /> I Have Submitted
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <Sparkles size={12} style={{ display: "inline", marginRight: 5 }} />
        JoinEazy Student Portal · Manage. Collaborate. Complete.
      </footer>

      {confirmItem && (
        <div className="modal-bg">
          <div className="modal">
            <div className="modal-icon"><CheckCircle size={23} /></div>
            <h2>Confirm Submission</h2>
            <p>
              Have you successfully submitted <strong>{confirmItem.title}</strong>?
              Please confirm only after completing your submission.
            </p>
            <div className="modal-actions">
              <button className="cancel" onClick={() => setConfirmItem(null)} disabled={busy}>Cancel</button>
              <button onClick={confirmSubmission} disabled={busy}>
                {busy ? "Confirming..." : "Yes, Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteItem && (
        <div className="modal-bg">
          <div className="modal">
            <div className="modal-icon" style={{ background: "#48232b", color: "#ff9ba4" }}>
              <Trash2 size={22} />
            </div>
            <h2>Delete Group?</h2>
            <p>
              Are you sure you want to delete <strong>{deleteItem.group_name}</strong>?
              This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="cancel" onClick={() => setDeleteItem(null)} disabled={busy}>Cancel</button>
              <button className="danger" disabled={busy} onClick={deleteGroup}>
                {busy ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}