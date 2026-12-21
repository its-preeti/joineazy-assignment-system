
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import {
  LayoutDashboard, ClipboardList, Users, FileCheck,
  BarChart3, LogOut, Plus, Search, Bell, CalendarDays,
  ExternalLink, MoreHorizontal, X, Menu, CheckCircle2,
  Clock, TrendingUp, GraduationCap, RefreshCw
} from "lucide-react";

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [assignments, setAssignments] = useState([]);
  const [groupsData, setGroupsData] = useState([]);
  const [submissionsData, setSubmissionsData] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    due_date: "",
    onedrive_link: "",
    group_ids: [],
    assign_to_all: false
  });

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Assignments", icon: ClipboardList },
    { name: "Groups", icon: Users },
    { name: "Submissions", icon: FileCheck },
    { name: "Analytics", icon: BarChart3 }
  ];

  // Load dashboard data
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [assignmentRes, groupRes, submissionRes] =
        await Promise.all([
          api.get("/assignments/all"),
          api.get("/groups/all"),
          api.get("/submissions/all")
        ]);

      setAssignments(Array.isArray(assignmentRes.data)
        ? assignmentRes.data : []);

      setGroupsData(Array.isArray(groupRes.data)
        ? groupRes.data : []);

      setSubmissionsData(Array.isArray(submissionRes.data)
        ? submissionRes.data : []);

    } catch (err) {
      console.error("Dashboard loading error:", err);
      setError(
        err.response?.data?.message ||
        "Dashboard data could not be loaded. Check backend APIs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Dashboard counts
  const totalGroups = groupsData.length;
  const totalAssignments = assignments.length;
  const totalStudents = groupsData.reduce(
    (total, group) => total + Number(group.member_count || 0), 0
  );

  const totalSubmissions = submissionsData.filter(
    item => item.status === "submitted" || item.status === "Submitted"
  ).length;

  const pendingSubmissions = Math.max(
    0,
    submissionsData.length - totalSubmissions
  );

  const completionRate = submissionsData.length
    ? Math.round((totalSubmissions / submissionsData.length) * 100)
    : 0;

  // Create assignment
  async function createAssignment(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!form.assign_to_all && form.group_ids.length === 0) {
      setError("Please select at least one group.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/assignments", {
        title: form.title.trim(),
        description: form.description,
        due_date: form.due_date,
        onedrive_link: form.onedrive_link,
        group_ids: form.group_ids,
        assign_to_all: form.assign_to_all
      });

      setForm({
        title: "",
        description: "",
        due_date: "",
        onedrive_link: "",
        group_ids: [],
        assign_to_all: false
      });

      setShowModal(false);
      setActiveTab("Assignments");
      setMessage("Assignment created successfully!");

      await loadData();

    } catch (err) {
      setError(
        err.response?.data?.message || "Assignment creation failed."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete assignment
  async function deleteAssignment(id) {
    if (!window.confirm("Are you sure you want to delete this assignment?")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/assignments/${id}`);
      setMessage("Assignment deleted successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete assignment."
      );
    }
  }

  // Search assignments
  const filteredAssignments = assignments.filter(item =>
    (item.title || "").toLowerCase().includes(search.toLowerCase())
  );

  // Helpers
  const getGroupNames = item => {
    if (!Array.isArray(item.assigned_groups)) return "No groups assigned";

    return item.assigned_groups
      .map(group => group.group_name)
      .filter(Boolean)
      .join(", ") || "No groups assigned";
  };

  const getStatus = item =>
    item.status === "submitted" || item.status === "Submitted"
      ? "Submitted"
      : "Pending";

  // Dashboard page
  function renderDashboard() {
    return (
      <>
        <div className="welcome">
          <div>
            <h2>Welcome back, {user?.name || "Admin"} 👋</h2>
            <p>Here's what's happening with your student assignments.</p>
          </div>

          <button className="primary-btn" onClick={() => setShowModal(true)}>
            <Plus size={18} /> Create Assignment
          </button>
        </div>

        <div className="stats-grid">
          <StatCard icon={GraduationCap} label="Total Students"
            value={totalStudents} color="blue" />
          <StatCard icon={Users} label="Total Groups"
            value={totalGroups} color="purple" />
          <StatCard icon={ClipboardList} label="Assignments"
            value={totalAssignments} color="orange" />
          <StatCard icon={CheckCircle2} label="Submissions"
            value={totalSubmissions} color="green" />
        </div>

        <div className="content-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Recent Assignments</h3>
                <p>Latest assignments created</p>
              </div>
              <button className="text-btn"
                onClick={() => setActiveTab("Assignments")}>
                View All
              </button>
            </div>

            {assignments.slice(0, 4).map(item => (
              <div className="assignment-row" key={item.id}>
                <div className="assignment-icon">
                  <ClipboardList size={20} />
                </div>
                <div className="assignment-info">
                  <h4>{item.title}</h4>
                  <p>
                    <CalendarDays size={13} />
                    Due: {item.due_date
                      ? String(item.due_date).slice(0, 10)
                      : "Not set"}
                  </p>
                </div>
                <span className="status active">Active</span>
              </div>
            ))}

            {assignments.length === 0 && (
              <p className="empty">No assignments created yet.</p>
            )}
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <h3>Group Overview</h3>
                <p>Registered student groups</p>
              </div>
              <button className="text-btn"
                onClick={() => setActiveTab("Groups")}>
                View All
              </button>
            </div>

            {groupsData.slice(0, 5).map(group => (
              <div className="performance-item" key={group.id}>
                <div className="performance-label">
                  <strong>{group.group_name}</strong>
                  <span>{group.member_count || 0} students</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill"
                    style={{
                      width: `${Math.min(
                        Number(group.member_count || 0) * 10, 100
                      )}%`
                    }} />
                </div>
              </div>
            ))}

            {groupsData.length === 0 && (
              <p className="empty">No groups available.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Submission Confirmations</h3>
              <p>Latest student submission records</p>
            </div>
            <button className="text-btn"
              onClick={() => setActiveTab("Submissions")}>
              View All
            </button>
          </div>

          <SubmissionTable
            data={submissionsData.slice(0, 5)}
            getStatus={getStatus}
          />
        </div>
      </>
    );
  }

  // Assignments page
  function renderAssignments() {
    return (
      <>
        <div className="section-heading">
          <div>
            <h2>Assignments</h2>
            <p>Create and manage student assignments.</p>
          </div>

          <button className="primary-btn" onClick={() => setShowModal(true)}>
            <Plus size={18} /> Create Assignment
          </button>
        </div>

        <div className="panel">
          <div className="search-box">
            <Search size={18} />
            <input
              placeholder="Search assignments..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="assignment-cards">
            {filteredAssignments.map(item => (
              <div className="assignment-card" key={item.id}>
                <div className="card-top">
                  <div className="assignment-icon">
                    <ClipboardList size={21} />
                  </div>
                  <button className="delete-btn"
                    onClick={() => deleteAssignment(item.id)}>
                    <X size={18} />
                  </button>
                </div>

                <h3>{item.title}</h3>
                <p>{item.description || "No description provided."}</p>

                <div className="card-meta">
                  <span>
                    <CalendarDays size={14} />
                    {item.due_date
                      ? String(item.due_date).slice(0, 10)
                      : "No due date"}
                  </span>
                  <span className="status active">Active</span>
                </div>

                <div className="card-groups">
                  <Users size={15} />
                  {getGroupNames(item)}
                </div>

                {item.onedrive_link && (
                  <a href={item.onedrive_link}
                    target="_blank"
                    rel="noreferrer"
                    className="link-btn">
                    Open Assignment <ExternalLink size={15} />
                  </a>
                )}
              </div>
            ))}

            {filteredAssignments.length === 0 && (
              <p className="empty">No assignments found.</p>
            )}
          </div>
        </div>
      </>
    );
  }

  // Groups page
  function renderGroups() {
    return (
      <>
        <div className="section-heading">
          <div>
            <h2>Student Groups</h2>
            <p>View all registered student groups.</p>
          </div>
        </div>

        <div className="group-grid">
          {groupsData.map(group => (
            <div className="panel group-card" key={group.id}>
              <div className="group-avatar">
                <Users size={24} />
              </div>
              <h3>{group.group_name}</h3>
              <p>{group.member_count || 0} Students</p>
              <div className="group-details">
                <span>Group ID</span>
                <strong>#{group.id}</strong>
              </div>
            </div>
          ))}

          {groupsData.length === 0 && (
            <div className="panel empty">No groups found.</div>
          )}
        </div>
      </>
    );
  }

  // Submissions page
  function renderSubmissions() {
    return (
      <>
        <div className="section-heading">
          <div>
            <h2>Submissions</h2>
            <p>Track student assignment confirmations.</p>
          </div>
        </div>

        <div className="stats-grid submission-stats">
          <StatCard icon={FileCheck} label="Total Records"
            value={submissionsData.length} color="blue" />
          <StatCard icon={CheckCircle2} label="Submitted"
            value={totalSubmissions} color="green" />
          <StatCard icon={Clock} label="Pending"
            value={pendingSubmissions} color="orange" />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h3>Submission Records</h3>
              <p>Group-wise submission confirmation status</p>
            </div>
          </div>

          <SubmissionTable
            data={submissionsData}
            getStatus={getStatus}
          />
        </div>
      </>
    );
  }

  // Analytics page
  function renderAnalytics() {
    return (
      <>
        <div className="section-heading">
          <div>
            <h2>Analytics</h2>
            <p>Overview of assignment performance.</p>
          </div>
        </div>

        <div className="stats-grid">
          <StatCard icon={ClipboardList} label="Total Assignments"
            value={totalAssignments} color="blue" />
          <StatCard icon={CheckCircle2} label="Submitted"
            value={totalSubmissions} color="green" />
          <StatCard icon={Clock} label="Pending"
            value={pendingSubmissions} color="orange" />
          <StatCard icon={TrendingUp} label="Completion Rate"
            value={`${completionRate}%`} color="purple" />
        </div>

        <div className="panel analytics-panel">
          <div className="panel-heading">
            <div>
              <h3>Assignment Overview</h3>
              <p>Current database records</p>
            </div>
          </div>

          <div className="analytics-item">
            <div className="performance-label">
              <strong>Submission completion</strong>
              <strong>{completionRate}%</strong>
            </div>
            <div className="progress-track large">
              <div className="progress-fill"
                style={{ width: `${completionRate}%` }} />
            </div>
          </div>

          <div className="analytics-item">
            <div className="performance-label">
              <strong>Total groups</strong>
              <strong>{totalGroups}</strong>
            </div>
          </div>

          <div className="analytics-item">
            <div className="performance-label">
              <strong>Total assignments</strong>
              <strong>{totalAssignments}</strong>
            </div>
          </div>
        </div>
      </>
    );
  }

  const pages = {
    Dashboard: renderDashboard,
    Assignments: renderAssignments,
    Groups: renderGroups,
    Submissions: renderSubmissions,
    Analytics: renderAnalytics
  };

  return (
    <div className="admin-layout">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; }
        .admin-layout {
          min-height: 100vh; background: #080d1c; color: #e8edf8;
          font-family: Inter, Arial, sans-serif; display: flex;
        }
        .sidebar {
          width: 255px; background: #0d1426; border-right: 1px solid #202b40;
          padding: 25px 17px; display: flex; flex-direction: column;
          position: fixed; top: 0; bottom: 0; left: 0; z-index: 20;
        }
        .brand { display: flex; align-items: center; gap: 11px; padding: 0 10px 35px; }
        .brand-icon {
          width: 39px; height: 39px; display: grid; place-items: center;
          border-radius: 12px; background: #2563eb; color: white; font-weight: 800;
        }
        .brand h2 { font-size: 19px; margin: 0; font-weight: 800; }
        .brand span { color: #60a5fa; }
        .menu-label { color: #66738c; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; padding: 0 12px; margin-bottom: 13px; }
        .nav-menu { display: flex; flex-direction: column; gap: 7px; }
        .nav-item {
          display: flex; align-items: center; gap: 13px; padding: 12px 13px;
          border: 0; background: transparent; color: #9ba9c0; border-radius: 9px;
          font-size: 13px; font-weight: 600; text-align: left; cursor: pointer;
          transition: .2s; width: 100%;
        }
        .nav-item:hover { background: #17243b; color: white; }
        .nav-item.active { background: #1d4ed8; color: white; }
        .sidebar-bottom { margin-top: auto; border-top: 1px solid #202b40; padding-top: 18px; }
        .profile { display: flex; align-items: center; gap: 10px; padding: 10px 7px 17px; }
        .profile-avatar { width: 38px; height: 38px; border-radius: 50%; background: #263b63; display: grid; place-items: center; color: #93c5fd; font-weight: 700; }
        .profile-info { min-width: 0; flex: 1; }
        .profile-info strong { display: block; font-size: 12px; }
        .profile-info small { color: #7e8ba3; font-size: 10px; }
        .logout-btn { display: flex; gap: 10px; align-items: center; border: 0; background: transparent; color: #f87171; padding: 11px; width: 100%; cursor: pointer; font-size: 13px; }
        .main-area { margin-left: 255px; width: calc(100% - 255px); min-height: 100vh; }
        .topbar { height: 75px; border-bottom: 1px solid #202b40; display: flex; align-items: center; justify-content: space-between; padding: 0 35px; background: #0b1222; }
        .topbar h3 { font-size: 15px; margin: 0; }
        .topbar small { color: #77859d; font-size: 11px; }
        .top-actions { display: flex; align-items: center; gap: 20px; }
        .icon-btn { border: 1px solid #27344b; color: #aebbd0; background: #111c30; width: 37px; height: 37px; border-radius: 10px; display: grid; place-items: center; }
        .admin-label { color: #9eacc2; font-size: 12px; }
        .page-content { padding: 32px 35px 50px; max-width: 1500px; margin: auto; }
        .welcome, .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 15px; margin-bottom: 26px; }
        .welcome h2, .section-heading h2 { font-size: 23px; margin: 0 0 7px; font-weight: 700; }
        .welcome p, .section-heading p { color: #8290a8; margin: 0; font-size: 12px; }
        .primary-btn { background: #2563eb; color: white; border: 0; padding: 11px 16px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-weight: 600; font-size: 12px; cursor: pointer; transition: .2s; }
        .primary-btn:hover { background: #1d4ed8; }
        .primary-btn:disabled { opacity: .6; cursor: not-allowed; }
        .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 17px; margin-bottom: 22px; }
        .stat-card { background: #111b2e; border: 1px solid #202e45; padding: 19px; border-radius: 12px; }
        .stat-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
        .stat-icon { width: 39px; height: 39px; display: grid; place-items: center; border-radius: 10px; }
        .stat-card h2 { font-size: 25px; margin: 0 0 5px; }
        .stat-card p { color: #8391a8; margin: 0; font-size: 11px; }
        .blue { background: #172e55; color: #60a5fa; }
        .purple { background: #302451; color: #c4a5fd; }
        .orange { background: #49321e; color: #fbad60; }
        .green { background: #153c35; color: #4ade80; }
        .content-grid { display: grid; grid-template-columns: 1.15fr .85fr; gap: 18px; margin-bottom: 20px; }
        .panel { background: #111b2e; border: 1px solid #202e45; border-radius: 12px; padding: 21px; margin-bottom: 20px; min-width: 0; }
        .panel-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; gap: 10px; }
        .panel-heading h3 { margin: 0 0 5px; font-size: 14px; }
        .panel-heading p { margin: 0; color: #8290a8; font-size: 11px; }
        .text-btn { color: #60a5fa; border: 0; background: transparent; font-size: 11px; font-weight: 600; cursor: pointer; }
        .assignment-row { display: flex; align-items: center; gap: 12px; padding: 13px 0; border-top: 1px solid #202e45; }
        .assignment-icon { flex-shrink: 0; width: 39px; height: 39px; display: grid; place-items: center; background: #1b3153; color: #76a9ff; border-radius: 10px; }
        .assignment-info { flex: 1; min-width: 0; }
        .assignment-info h4 { font-size: 12px; margin: 0 0 6px; }
        .assignment-info p { margin: 0; color: #8290a8; font-size: 10px; display: flex; align-items: center; gap: 5px; }
        .status { border-radius: 20px; padding: 5px 9px; font-size: 10px; font-weight: 600; white-space: nowrap; }
        .status.active { color: #4ade80; background: #153c35; }
        .status.pending { color: #fbbf24; background: #493819; }
        .performance-item { margin: 18px 0; }
        .performance-label { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 9px; gap: 10px; }
        .performance-label span { color: #a8b4c7; }
        .progress-track { width: 100%; height: 7px; background: #26334a; border-radius: 20px; overflow: hidden; margin-bottom: 7px; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, #2563eb, #60a5fa); border-radius: 20px; }
        .section-heading { margin-bottom: 24px; }
        .search-box { display: flex; align-items: center; gap: 10px; padding: 0 13px; border: 1px solid #2b3951; background: #0c1628; border-radius: 8px; max-width: 350px; margin-bottom: 22px; color: #8290a8; }
        .search-box input { background: transparent; border: 0; outline: 0; color: white; padding: 12px 0; width: 100%; font-size: 12px; }
        .assignment-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 15px; }
        .assignment-card { border: 1px solid #293750; border-radius: 11px; padding: 17px; background: #0d1729; min-width: 0; }
        .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
        .delete-btn { border: 0; background: transparent; color: #8290a8; cursor: pointer; }
        .delete-btn:hover { color: #f87171; }
        .assignment-card h3 { font-size: 14px; margin: 0 0 8px; }
        .assignment-card > p { color: #8290a8; font-size: 11px; line-height: 1.6; min-height: 35px; overflow-wrap: anywhere; }
        .card-meta { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 15px 0; }
        .card-meta > span:first-child, .card-groups { display: flex; gap: 6px; align-items: center; color: #a7b3c8; font-size: 10px; }
        .card-groups { padding: 11px 0; border-top: 1px solid #26334a; overflow-wrap: anywhere; }
        .link-btn { color: #60a5fa; display: flex; gap: 7px; align-items: center; font-size: 11px; font-weight: 600; margin-top: 12px; }
        .group-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .group-card { text-align: center; }
        .group-avatar { width: 52px; height: 52px; margin: 0 auto 14px; display: grid; place-items: center; background: #1b3153; color: #60a5fa; border-radius: 15px; }
        .group-card h3 { margin: 0 0 6px; font-size: 14px; }
        .group-card > p { margin: 0 0 16px; color: #8290a8; font-size: 11px; }
        .group-details { display: flex; justify-content: space-between; border-top: 1px solid #26334a; padding-top: 12px; color: #8290a8; font-size: 11px; }
        .group-details strong { color: #e8edf8; }
        .submission-table-wrap { width: 100%; overflow-x: auto; }
        .submission-table { width: 100%; border-collapse: collapse; min-width: 550px; }
        .submission-table th { color: #8290a8; text-align: left; font-size: 10px; font-weight: 600; padding: 12px 10px; border-bottom: 1px solid #293750; }
        .submission-table td { padding: 15px 10px; font-size: 11px; border-bottom: 1px solid #202e45; color: #d5deed; }
        .submission-table tr:last-child td { border-bottom: 0; }
        .analytics-panel { max-width: 800px; }
        .analytics-item { margin: 25px 0; }
        .progress-track.large { height: 11px; }
        .empty { color: #8290a8; text-align: center; padding: 30px; font-size: 12px; }
        .message { padding: 12px 15px; border-radius: 8px; margin-bottom: 15px; font-size: 12px; }
        .success-message { color: #86efac; background: #153c35; }
        .error-message { color: #fca5a5; background: #451e2a; }
        .modal-overlay { position: fixed; inset: 0; background: #030712c9; display: grid; place-items: center; z-index: 50; padding: 15px; overflow-y: auto; }
        .modal { width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; background: #111b2e; border: 1px solid #34435d; border-radius: 14px; padding: 25px; box-shadow: 0 20px 70px #0008; }
        .modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 22px; }
        .modal-header h2 { font-size: 18px; margin: 0; }
        .close-btn { border: 0; background: transparent; color: #a7b3c8; cursor: pointer; }
        .form-field { margin-bottom: 15px; }
        .form-field > label { display: block; color: #b8c4d8; font-size: 11px; font-weight: 600; margin-bottom: 8px; }
        .form-field input:not([type="checkbox"]), .form-field textarea { width: 100%; border: 1px solid #30405a; background: #0b1527; border-radius: 8px; padding: 12px; outline: 0; color: white; font: inherit; font-size: 12px; }
        .form-field input:focus, .form-field textarea:focus { border-color: #3b82f6; }
        .form-field textarea { min-height: 90px; resize: vertical; }
        .group-option { display: flex !important; align-items: center; gap: 10px; padding: 7px 0; margin: 0 !important; color: #d5deed !important; }
        .group-option input { accent-color: #2563eb; }
        .group-picker { max-height: 150px; overflow-y: auto; border: 1px solid #30405a; border-radius: 8px; padding: 10px 12px; margin-top: 10px; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 22px; }
        .cancel-btn { border: 1px solid #34435d; background: transparent; color: #b8c4d8; padding: 10px 15px; border-radius: 8px; cursor: pointer; font-size: 12px; }
        .mobile-menu { display: none; border: 0; background: transparent; color: white; cursor: pointer; }
        .loading-area { padding: 60px 20px; text-align: center; color: #a8b4c7; }
        .refresh-btn { display: inline-flex; align-items: center; gap: 7px; background: #172e55; color: #93c5fd; border: 1px solid #30405a; padding: 9px 12px; border-radius: 8px; cursor: pointer; font-size: 11px; }
        @media(max-width: 1050px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .content-grid { grid-template-columns: 1fr; }
          .group-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media(max-width: 700px) {
          .sidebar { transform: translateX(-100%); transition: .25s; }
          .sidebar.open { transform: translateX(0); }
          .main-area { margin-left: 0; width: 100%; }
          .topbar { padding: 0 17px; height: 65px; }
          .mobile-menu { display: block; }
          .page-content { padding: 24px 16px 40px; }
          .welcome, .section-heading { align-items: flex-start; flex-direction: column; }
          .stats-grid { gap: 10px; }
          .stat-card { padding: 14px; }
          .stat-card h2 { font-size: 21px; }
          .assignment-cards, .group-grid { grid-template-columns: 1fr; }
          .top-actions { gap: 10px; }
          .admin-label { display: none; }
        }
      `}</style>

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">J</div>
          <h2>Join<span>eazy</span></h2>
        </div>

        <div className="menu-label">MAIN MENU</div>

        <nav className="nav-menu">
          {menuItems.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${activeTab === item.name ? "active" : ""}`}
                onClick={() => {
                  setActiveTab(item.name);
                  setSidebarOpen(false);
                  setSearch("");
                  setMessage("");
                  setError("");
                }}
              >
                <Icon size={18} /> {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="profile-avatar">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="profile-info">
              <strong>{user?.name || "Administrator"}</strong>
              <small>Administrator</small>
            </div>
            <MoreHorizontal size={18} color="#8492a8" />
          </div>

          <button className="logout-btn" onClick={logout}>
            <LogOut size={17} /> Logout
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <button className="mobile-menu"
              onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu size={22} />
            </button>
            <div>
              <h3>{activeTab}</h3>
              <small>Admin Panel / {activeTab}</small>
            </div>
          </div>

          <div className="top-actions">
            <button className="icon-btn" title="Refresh data" onClick={loadData}>
              <RefreshCw size={16} />
            </button>
            <button className="icon-btn">
              <Bell size={17} />
            </button>
            <span className="admin-label">Admin Account</span>
          </div>
        </header>

        <div className="page-content">
          {message && (
            <div className="message success-message">{message}</div>
          )}

          {error && (
            <div className="message error-message">{error}</div>
          )}

          {loading ? (
            <div className="loading-area">Loading dashboard data...</div>
          ) : (
            pages[activeTab]()
          )}
        </div>
      </main>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Assignment</h2>
              <button className="close-btn"
                onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createAssignment}>
              <div className="form-field">
                <label>Assignment Title *</label>
                <input
                  required
                  placeholder="Enter assignment title"
                  value={form.title}
                  onChange={e => setForm({
                    ...form, title: e.target.value
                  })}
                />
              </div>

              <div className="form-field">
                <label>Description</label>
                <textarea
                  placeholder="Enter assignment description"
                  value={form.description}
                  onChange={e => setForm({
                    ...form, description: e.target.value
                  })}
                />
              </div>

              <div className="form-field">
                <label>Due Date *</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={form.due_date}
                  onChange={e => setForm({
                    ...form, due_date: e.target.value
                  })}
                />
              </div>

              <div className="form-field">
                <label>OneDrive Assignment Link *</label>
                <input
                  type="url"
                  required
                  placeholder="https://1drv.ms/..."
                  value={form.onedrive_link}
                  onChange={e => setForm({
                    ...form, onedrive_link: e.target.value
                  })}
                />
              </div>

              <div className="form-field">
                <label>Assign To Groups *</label>

                <label className="group-option">
                  <input
                    type="checkbox"
                    checked={form.assign_to_all}
                    onChange={e => setForm({
                      ...form,
                      assign_to_all: e.target.checked,
                      group_ids: []
                    })}
                  />
                  Assign to all groups
                </label>

                {!form.assign_to_all && (
                  <div className="group-picker">
                    {groupsData.map(group => (
                      <label className="group-option" key={group.id}>
                        <input
                          type="checkbox"
                          checked={form.group_ids.includes(Number(group.id))}
                          onChange={e => {
                            const id = Number(group.id);

                            setForm(prev => ({
                              ...prev,
                              group_ids: e.target.checked
                                ? [...prev.group_ids, id]
                                : prev.group_ids.filter(item => item !== id)
                            }));
                          }}
                        />
                        {group.group_name}
                      </label>
                    ))}

                    {groupsData.length === 0 && (
                      <p className="empty">No groups available.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-btn"
                  onClick={() => setShowModal(false)}>
                  Cancel
                </button>

                <button type="submit" className="primary-btn"
                  disabled={saving}>
                  <Plus size={16} />
                  {saving ? "Creating..." : "Create Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
        <MoreHorizontal size={19} color="#77859d" />
      </div>
      <h2>{value}</h2>
      <p>{label}</p>
    </div>
  );
}

function SubmissionTable({ data, getStatus }) {
  return (
    <div className="submission-table-wrap">
      <table className="submission-table">
        <thead>
          <tr>
            <th>STUDENT</th>
            <th>GROUP</th>
            <th>ASSIGNMENT</th>
            <th>STATUS</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item, index) => {
            const status = getStatus(item);

            return (
              <tr key={item.id || index}>
                <td>
                  {item.student_name || item.student || item.name || "Student"}
                </td>
                <td>
                  {item.group_name || item.group || "—"}
                </td>
                <td>
                  {item.assignment_title || item.assignment || "—"}
                </td>
                <td>
                  <span className={`status ${
                    status === "Submitted" ? "active" : "pending"
                  }`}>
                    {status}
                  </span>
                </td>
              </tr>
            );
          })}

          {data.length === 0 && (
            <tr>
              <td colSpan="4" className="empty">
                No submission records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
