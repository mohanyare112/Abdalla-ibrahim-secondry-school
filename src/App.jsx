import { useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, CalendarDays, CheckCircle2, ChevronRight, ClipboardList,
  GraduationCap, LayoutDashboard, LogOut, Menu, Plus, RefreshCw, School,
  ShieldCheck, Users, Wallet, X, FileText, Bell, Settings, Search
} from "lucide-react";
import { supabase, loginEmail } from "./supabase";

const SCHOOL = "ABDALLA IBRAHIM SECONDARY SCHOOL";
const ROLES = {
  admin: "Admin",
  student: "Student",
  student_affairs: "Student Affairs",
  financial: "Financial",
  teacher: "Teacher"
};
const NAV = {
  admin: ["Overview", "Accounts", "Students", "Classes & Subjects", "Examinations", "Attendance", "Finance", "Promotion", "Reports", "Announcements", "Audit Logs"],
  student: ["My Overview", "My Results", "My Attendance", "My Timetable", "Announcements"],
  student_affairs: ["Overview", "Register Student", "Student Records", "Attendance", "Announcements"],
  financial: ["Overview", "Record Payment", "Payments", "Expenses", "Student Debts", "Reports"],
  teacher: ["Overview", "My Classes", "Enter Marks", "My Results", "Timetable"]
};

const money = (n) => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);

async function getActiveAcademicYear() {
  const { data, error } = await supabase
    .from("academic_years")
    .select("id,year,end_year,year_label,active")
    .eq("active", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Ma jiro Academic Year active ah. Admin ha hubiyo Academic Year Management.");
  return data;
}

const academicYearLabel = (year) => year?.year_label || (year?.year && year?.end_year ? `${year.year}/${year.end_year}` : "Academic Year unavailable");

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [page, setPage] = useState("Overview");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeYearLabel, setActiveYearLabel] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) { setProfile(null); setActiveYearLabel(""); return; }
    loadProfile();
    getActiveAcademicYear()
      .then(year => setActiveYearLabel(academicYearLabel(year)))
      .catch(error => { console.warn("Academic year loading:", error.message); setActiveYearLabel("Academic Year unavailable"); });
  }, [session]);

  async function loadProfile() {
    if (!session?.user?.id) return;
    setProfileLoading(true);
    setNotice("");
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      if (error) throw error;
      if (!data) throw new Error("Profile-ka user-kan lagama helin database-ka.");
      setProfile(data);
      setPage(data.role === "admin" ? "Overview" : NAV[data.role]?.[0] || "Overview");
    } catch (error) {
      console.error("Profile loading error:", error);
      setProfile(null);
      setNotice(error?.message || "Cilad ayaa dhacday markii account-ka la akhrinayay.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function login(id, password) {
    setBusy(true); setNotice("");
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(id), password });
    setBusy(false);
    if (error) setNotice("ID ama Password waa khalad, ama account-ka waa xiran yahay.");
  }

  async function logout() {
    await supabase.auth.signOut();
    setSession(null); setProfile(null); setPage("Overview");
  }

  if (!session) return <Login onLogin={login} busy={busy} notice={notice} />;
  if (!profile) return (
    <div className="loading" style={{ padding: 24, textAlign: "center" }}>
      {profileLoading ? (
        <><div className="spinner" /> Loading account...</>
      ) : (
        <>
          <h3>Account-ka lama soo gelin</h3>
          <p style={{ maxWidth: 520, margin: "12px auto", color: "#b91c1c", overflowWrap: "anywhere" }}>
            {notice || "Fadlan mar kale isku day."}
          </p>
          <button className="primary-btn" onClick={loadProfile}>Try again</button>
          <button className="secondary-btn" onClick={logout} style={{ marginLeft: 8 }}>Sign out</button>
        </>
      )}
    </div>
  );

  const role = profile.role;
  if (!ROLES[role]) return <div className="loading">Account role lama aqoonsan. La xiriir Admin.</div>;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><School size={25}/></div>
          <div><b>ABDALLA IBRAHIM</b><small>SECONDARY SCHOOL</small></div>
          <button className="icon-btn mobile-close" onClick={() => setMenuOpen(false)}><X/></button>
        </div>
        <div className="side-label">WORKSPACE</div>
        {NAV[role].map((item, i) => (
          <button key={item} className={`nav-item ${page === item ? "active" : ""}`} onClick={() => {setPage(item);setMenuOpen(false);}}>
            {navIcon(item)}<span>{item}</span>{page === item && <ChevronRight size={15}/>}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="profile-mini"><div className="avatar">{(profile.full_name || "U").slice(0,1).toUpperCase()}</div><div><b>{profile.full_name}</b><small>{ROLES[role]}</small></div></div>
          <button className="nav-item logout" onClick={logout}><LogOut size={18}/> Sign out</button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMenuOpen(true)}><Menu/></button>
          <div><div className="crumb">{ROLES[role]} / {page}</div><h1>{page}</h1></div>
          <div className="top-right"><span className="online-dot"/> <span>{activeYearLabel || "Loading academic year..."}</span><span>{profile.full_name}</span><div className="avatar">{(profile.full_name || "U").slice(0,1).toUpperCase()}</div></div>
        </header>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        <div className="content">
          <Dashboard role={role} page={page} profile={profile} setNotice={setNotice}/>
        </div>
        <footer>{SCHOOL} <span>•</span> School Management System</footer>
      </main>
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)}/>}
    </div>
  );
}

function navIcon(label) {
  const map = { Overview:LayoutDashboard, "My Overview":LayoutDashboard, Accounts:ShieldCheck, Students:Users, "Student Records":Users, "Register Student":Plus, "Classes & Subjects":BookOpen, Examinations:ClipboardList, Attendance:CalendarDays, Finance:Wallet, "Record Payment":Wallet, Payments:Wallet, Expenses:Wallet, "Student Debts":Wallet, Reports:FileText, "Audit Logs":Activity, "My Results":GraduationCap, "My Attendance":CalendarDays, "My Timetable":CalendarDays, Announcements:Bell, "My Classes":Users, "Enter Marks":ClipboardList, Timetable:CalendarDays, Promotion:RefreshCw };
  const Icon = map[label] || LayoutDashboard;
  return <Icon size={18}/>;
}

function Login({ onLogin, busy, notice }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  return <div className="login-page">
    <div className="login-art">
      <div className="art-glow"/>
      <div className="login-brand"><div className="crest"><GraduationCap size={38}/></div><span>ABDALLA IBRAHIM<br/><b>SECONDARY SCHOOL</b></span></div>
      <div className="hero-copy"><div className="eyebrow">LEARN • LEAD • SUCCEED</div><h1>Welcome to your<br/><em>school community.</em></h1><p>A unified platform for students, teachers and school administration.</p></div>
      <div className="art-footer">AISS • SCHOOL MANAGEMENT SYSTEM</div>
    </div>
    <div className="login-panel">
      <div className="login-card">
        <div className="small-crest"><School size={25}/></div>
        <div className="eyebrow dark">SECURE PORTAL</div>
        <h2>Sign in to your account</h2>
        <p className="muted">Enter the ID and password provided by your school.</p>
        <form onSubmit={e => {e.preventDefault();onLogin(id,password);}}>
          <label>USER ID</label><input value={id} onChange={e=>setId(e.target.value)} placeholder="e.g. AISS26001 or staff ID" autoComplete="username" required/>
          <div className="password-label"><label>PASSWORD</label><button type="button" onClick={()=>setShow(!show)}>{show?"Hide":"Show"}</button></div>
          <input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" required/>
          {notice && <div className="error">{notice}</div>}
          <button className="primary-btn full" disabled={busy}>{busy?"Signing in...":"Sign in"} <ChevronRight size={18}/></button>
        </form>
        <div className="login-help"><ShieldCheck size={16}/> Access is restricted to authorized school users.</div>
      </div>
      <div className="copyright">© {new Date().getFullYear()} {SCHOOL}</div>
    </div>
  </div>;
}

function Dashboard({ role, page, profile, setNotice }) {
  const [stats, setStats] = useState({students:0,teachers:0,classes:4,payments:0,attendance:0});
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => { load(); }, [role,page,refresh]);
  async function load() {
    setLoading(true);
    try {
      if (["admin","student_affairs"].includes(role)) {
        const {count} = await supabase.from("students").select("*",{count:"exact",head:true});
        setStats(s=>({...s,students:count||0}));
      }
      if (role === "admin") {
        const [{count: teachers},{count: classes}] = await Promise.all([
          supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","teacher"),
          supabase.from("classes").select("*",{count:"exact",head:true})
        ]);
        setStats(s=>({...s,teachers:teachers||0,classes:classes||4}));
      }
      if (role === "financial" || role === "admin") {
        const {data} = await supabase.from("payments").select("amount").limit(1000);
        setStats(s=>({...s,payments:(data||[]).reduce((a,x)=>a+Number(x.amount||0),0)}));
      }
      if (role === "student" && page === "My Results") {
        const [studentResult, year] = await Promise.all([
          supabase.from("students").select("id").eq("profile_id",profile.id).single(),
          getActiveAcademicYear()
        ]);
        if (studentResult.error) throw studentResult.error;
        if (studentResult.data) {
          const {data,error} = await supabase.from("exam_results").select("*")
            .eq("student_id",studentResult.data.id)
            .eq("academic_year_id",year.id)
            .order("created_at",{ascending:false});
          if (error) throw error;
          setRows(data||[]);
        }
      }
    } catch {}
    setLoading(false);
  }

  if (page === "Overview" || page === "My Overview") return <Overview role={role} stats={stats} profile={profile} loading={loading} setNotice={setNotice}/>;
  if (page === "Register Student") return <RegisterStudent setNotice={setNotice} onDone={()=>setRefresh(x=>x+1)}/>;
  if (page === "Student Records" || page === "Students") return <StudentRecords role={role}/>;
  if (page === "Attendance" || page === "My Attendance") return <Attendance role={role} profile={profile} setNotice={setNotice}/>;
  if (page === "Promotion") return <Promotion setNotice={setNotice}/>;
  if (page === "Accounts") return <Accounts setNotice={setNotice}/>;
  if (page === "Enter Marks") return <EnterMarks profile={profile} setNotice={setNotice}/>;
  if (page === "Examinations") return <Examinations setNotice={setNotice}/>;
  if (page === "Finance" || page === "Record Payment" || page === "Payments" || page === "Expenses" || page === "Student Debts") return <Finance page={page} setNotice={setNotice} profile={profile}/>;
  if (page === "My Results") return <Results rows={rows} loading={loading}/>;
  if (page === "Classes & Subjects") return <Classes/>;
  if (page === "Reports" || page === "Audit Logs") return <Reports page={page}/>;
  if (page.includes("Timetable")) return <Placeholder title="Timetable" desc="Jadwalka casharrada waxaa halkan ka maamuli doona maamulka dugsiga."/>;
  if (page === "Announcements") return <Announcements role={role} setNotice={setNotice}/>;
  if (page === "My Classes") return <TeacherClasses profile={profile}/>;
  return <Placeholder title={page} desc="Qaybtan waxay diyaar u tahay in lagu sii ballaariyo nidaamka." />;
}

function Overview({role,stats,profile,loading,setNotice}) {
  const cards = role==="admin" ? [["Total Students",stats.students,Users],["Teachers",stats.teachers,GraduationCap],["Classes",stats.classes,BookOpen],["Payments Recorded",money(stats.payments),Wallet]]
  : role==="student_affairs" ? [["Registered Students",stats.students,Users],["Attendance", "Daily records",CalendarDays],["Student Records","Manage",FileText]]
  : role==="financial" ? [["Total Payments",money(stats.payments),Wallet],["Transactions","View records",Activity]]
  : role==="teacher" ? [["Assigned Classes","View classes",BookOpen],["Marks Entry","Examinations",ClipboardList]]
  : [["My Profile",profile.full_name,Users],["My Student ID",profile.login_id,GraduationCap],["My Learning","Results & timetable",BookOpen]];
  return <><div className="welcome"><div><div className="eyebrow dark">YOUR WORKSPACE</div><h2>Welcome back, {profile.full_name?.split(" ")[0]}.</h2><p>Here is your {ROLES[role].toLowerCase()} workspace for {SCHOOL.toLowerCase()}.</p></div><div className="date-chip"><CalendarDays size={16}/>{new Date().toLocaleDateString()}</div></div>
    <div className="stat-grid">{cards.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={19}/></div><strong>{loading?"…":value}</strong><small>Current school records</small></div>)}</div>
    <div className="section-heading"><div><h3>Quick access</h3><p>Choose a section from the menu to continue.</p></div></div>
    <div className="quick-grid">{(role==="admin"?["Accounts","Students","Examinations","Promotion","Reports"]:role==="student_affairs"?["Register Student","Student Records","Attendance"]:role==="financial"?["Record Payment","Payments","Expenses","Student Debts"]:role==="teacher"?["My Classes","Enter Marks","My Results","Timetable"]:["My Results","My Attendance","My Timetable","Announcements"]).map(x=><div className="quick-card" key={x}><div className="quick-icon">{navIcon(x)}</div><b>{x}</b><span>Open section <ChevronRight size={14}/></span></div>)}</div>
  </>;
}

function RegisterStudent({setNotice,onDone}) {
  const [form,setForm]=useState({full_name:"",gender:"",class_name:"F1",admission_year:String(new Date().getFullYear()),password:""});
  const [created,setCreated]=useState(null); const [busy,setBusy]=useState(false);
  const change=e=>setForm({...form,[e.target.name]:e.target.value});
  async function submit(e) {
    e.preventDefault(); setBusy(true); setCreated(null);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error("Admin login-ka wuu dhacay. Fadlan mar kale gal.");
      }

      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          action: "create_student",
          full_name: form.full_name,
          class_name: form.class_name,
          admission_year: Number(form.admission_year),
          password: form.password || undefined,
          gender: form.gender
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) {
        let message = error.message || "Student registration failed.";
        try {
          const details = await error.context.clone().json();
          message = details.details || details.error || message;
        } catch {}
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);
      setCreated(data); setForm({full_name:"",gender:"",class_name:"F1",admission_year:String(new Date().getFullYear()),password:""});
      onDone?.(); setNotice("Ardayga si guul leh ayaa loo diiwaangeliyey.");
    } catch(err) { setNotice(err.message||"Student registration failed."); }
    setBusy(false);
  }
  return <div className="panel form-panel"><div className="panel-title"><div><h2>Register New Student</h2><p>Student ID si automatic ah ayaa loo samaynayaa.</p></div><Users/></div>
    {created && <div className="success-box"><CheckCircle2/><div><b>Student account created</b><p>Student ID: <strong>{created.login_id}</strong></p><p>Temporary password: <strong>{created.password || "Password-ka aad gelisay"}</strong></p><small>Fadlan si ammaan ah ugu dhiib ardayga. Password-ka lama soo bandhigi doono mar kale.</small></div></div>}
    <form className="form-grid" onSubmit={submit}>
      <Field label="Student full name"><input name="full_name" value={form.full_name} onChange={change} required placeholder="Full name"/></Field>
      <Field label="Class"><select name="class_name" value={form.class_name} onChange={change}><option>F1</option><option>F2</option><option>F3</option><option>F4</option></select></Field>
      <Field label="Admission year"><input name="admission_year" type="number" min="2000" max="2099" value={form.admission_year} onChange={change} required/></Field>
      <Field label="Gender"><select name="gender" value={form.gender} onChange={change}><option value="">Select</option><option>Male</option><option>Female</option></select></Field>
      <Field label="Student password (leave blank for auto-generated)"><input name="password" minLength="8" value={form.password} onChange={change} placeholder="At least 8 characters" type="text"/></Field>
      <div className="form-actions"><button className="primary-btn" disabled={busy}>{busy?"Creating...":"Register student"} <Plus size={17}/></button></div>
    </form>
    <div className="hint">ID format: AISS + year (2 digits) + yearly sequence. Example: AISS26001, AISS26002, AISS27001.</div>
  </div>;
}

function Field({label,children}) { return <label className="field"><span>{label}</span>{children}</label>; }

function StudentRecords({role}) {
  const [items,setItems]=useState([]);
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [editing,setEditing]=useState(null);
  const [saving,setSaving]=useState(false);

  async function loadStudents() {
    setLoading(true);
    const {data,error}=await supabase
      .from("students")
      .select("*, profiles:profile_id(full_name,login_id,active)")
      .order("created_at",{ascending:false});
    if(error) console.error("Student records loading:",error);
    setItems(data||[]);
    setLoading(false);
  }

  useEffect(()=>{loadStudents();},[]);

  const filtered=items.filter(s=>
    (s.profiles?.full_name||"").toLowerCase().includes(search.toLowerCase()) ||
    (s.profiles?.login_id||"").toLowerCase().includes(search.toLowerCase())
  );

  function startEdit(student) {
    setEditing({
      id:student.id,
      login_id:student.profiles?.login_id||"",
      full_name:student.profiles?.full_name||"",
      class_name:student.class_name||"F1",
      gender:student.gender||"",
      parent_name:student.parent_name||"",
      parent_phone:student.parent_phone||"",
      active:student.profiles?.active===true
    });
  }

  async function saveStudent(e) {
    e.preventDefault();
    if(!editing) return;
    setSaving(true);
    const {error}=await supabase.rpc("update_student_details",{
      p_student_id:editing.id,
      p_full_name:editing.full_name.trim(),
      p_class_name:editing.class_name,
      p_gender:editing.gender,
      p_parent_name:editing.parent_name,
      p_parent_phone:editing.parent_phone,
      p_active:editing.active
    });
    setSaving(false);
    if(error) {
      alert("Student lama kaydin: "+error.message);
      return;
    }
    setEditing(null);
    await loadStudents();
    alert("Xogta ardayga si guul leh ayaa loo cusboonaysiiyey.");
  }

  return <div className="panel">
    <div className="panel-title"><div><h2>Student Records</h2><p>Registered students and their school information.</p></div><Users/></div>
    <div className="searchbox"><Search size={17}/><input placeholder="Search name or student ID" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    <div className="table-wrap"><table><thead><tr><th>Student ID</th><th>Full name</th><th>Class</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {filtered.map(s=><tr key={s.id}>
        <td>{s.profiles?.login_id}</td><td>{s.profiles?.full_name}</td><td>{s.class_name}</td>
        <td><span className="pill">{s.profiles?.active?"Active":"Inactive"}</span></td>
        <td><button type="button" className="secondary-btn small" onClick={()=>startEdit(s)}>Edit</button></td>
      </tr>)}
    </tbody></table>{loading&&<p className="empty">Loading...</p>}{!loading&&!filtered.length&&<p className="empty">No students found.</p>}</div>

    {editing&&<div className="panel form-panel" style={{marginTop:20}}>
      <div className="panel-title"><div><h2>Edit Student Information</h2><p>Student ID-ga lama beddeli karo.</p></div></div>
      <form className="form-grid" onSubmit={saveStudent}>
        <Field label="Student ID (Permanent)"><input value={editing.login_id} readOnly disabled/></Field>
        <Field label="Full name"><input required value={editing.full_name} onChange={e=>setEditing({...editing,full_name:e.target.value})}/></Field>
        <Field label="Class"><select value={editing.class_name} onChange={e=>setEditing({...editing,class_name:e.target.value})}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Gender"><select value={editing.gender} onChange={e=>setEditing({...editing,gender:e.target.value})}><option value="">Not specified</option><option value="Male">Male</option><option value="Female">Female</option></select></Field>
        <Field label="Parent name"><input value={editing.parent_name} onChange={e=>setEditing({...editing,parent_name:e.target.value})}/></Field>
        <Field label="Parent phone"><input type="tel" value={editing.parent_phone} onChange={e=>setEditing({...editing,parent_phone:e.target.value})}/></Field>
        <Field label="Account status"><select value={editing.active?"active":"inactive"} onChange={e=>setEditing({...editing,active:e.target.value==="active"})}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
        <div className="form-actions"><button type="button" className="secondary-btn" disabled={saving} onClick={()=>setEditing(null)}>Cancel</button><button className="primary-btn" disabled={saving}>{saving?"Saving...":"Save changes"}</button></div>
      </form>
    </div>}
  </div>;
}

function Attendance({role,profile,setNotice}) {
  const [students,setStudents]=useState([]); const [date,setDate]=useState(today()); const [records,setRecords]=useState({}); const [loading,setLoading]=useState(true); const [existing,setExisting]=useState([]);
  useEffect(()=>{(async()=>{
    if(role==="admin"){
      const {data}=await supabase.from("attendance").select("attendance_date,status,student_id").order("attendance_date",{ascending:false}).limit(100);
      setExisting(data||[]); setLoading(false); return;
    }
    const {data}=await supabase.from("students").select("id,class_name,profiles:profile_id(id,full_name,login_id)").order("class_name");
    setStudents(data||[]);setLoading(false);
  })();},[role]);
  async function save() {
    const rows=students.filter(s=>records[s.id]).map(s=>({student_id:s.id,attendance_date:date,status:records[s.id],recorded_by:profile.id}));
    if(!rows.length){setNotice("Dooro attendance-ka ardayda marka hore.");return;}
    const {error}=await supabase.from("attendance").upsert(rows,{onConflict:"student_id,attendance_date"});
    setNotice(error?error.message:"Attendance waa la kaydiyey.");
  }
  if(role==="student") return <MyAttendance profile={profile}/>;
  if(role==="admin") return <div className="panel"><div className="panel-title"><div><h2>Attendance Overview</h2><p>Admin can view attendance reports. Only Student Affairs records attendance.</p></div><CalendarDays/></div><DataTable rows={existing} columns={["attendance_date","student_id","status"]}/></div>;
  return <div className="panel"><div className="panel-title"><div><h2>Student Attendance</h2><p>Student Affairs only — teachers cannot take attendance.</p></div><CalendarDays/></div>
    <Field label="Attendance date"><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
    {loading?<p className="empty">Loading students...</p>:<div className="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Class</th><th>Attendance</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.profiles?.full_name}</td><td>{s.profiles?.login_id}</td><td>{s.class_name}</td><td><select value={records[s.id]||""} onChange={e=>setRecords({...records,[s.id]:e.target.value})}><option value="">Choose</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></td></tr>)}</tbody></table></div>}
    <button className="primary-btn" onClick={save}>Save attendance <CheckCircle2 size={17}/></button>
  </div>;
}
function MyAttendance({profile}) {
  const [rows,setRows]=useState([]);
  useEffect(()=>{(async()=>{const {data:st}=await supabase.from("students").select("id").eq("profile_id",profile.id).single();if(st){const {data}=await supabase.from("attendance").select("*").eq("student_id",st.id).order("attendance_date",{ascending:false}).limit(100);setRows(data||[]);}})();},[]);
  return <div className="panel"><h2>My Attendance</h2><DataTable rows={rows} columns={["attendance_date","status"]}/></div>;
}

function Promotion({setNotice}) {
  const [activeYear, setActiveYear] = useState(null);
  const [targetYear, setTargetYear] = useState("");
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState(null);
  const [loading,setLoading]=useState(true);

  useEffect(() => {
    (async () => {
      try {
        const year = await getActiveAcademicYear();
        setActiveYear(year);
        setTargetYear(String(Number(year.year) + 1));
      } catch (error) {
        setNotice(error.message);
      } finally { setLoading(false); }
    })();
  }, []);

  async function run(dryRun=true) {
    if (!activeYear || !targetYear || Number(targetYear) !== Number(activeYear.year) + 1) {
      setNotice("Sanadka cusub waa inuu ka dambeeyaa sanad-dugsiyeedka hadda active-ka ah.");
      return;
    }
    setBusy(true);
    const {data,error}=await supabase.rpc("promote_students",{
      target_academic_year:Number(targetYear),
      dry_run:dryRun
    });
    setBusy(false);
    if(error){setNotice(error.message);return;}
    setPreview(data);
    if(!dryRun){
      setNotice("Promotion waa la dhammeystiray. Academic Year-ka cusub hadda waa active.");
      try { const next = await getActiveAcademicYear(); setActiveYear(next); setTargetYear(String(Number(next.year)+1)); }
      catch (e) { setNotice(e.message); }
    }
  }

  const targetLabel = targetYear ? `${targetYear}/${Number(targetYear)+1}` : "—";
  return <div className="panel form-panel"><div className="panel-title"><div><h2>Academic Year Promotion</h2><p>PASS students advance; FAIL students repeat their class.</p></div><RefreshCw/></div>
    {loading ? <p className="empty">Loading academic year...</p> : !activeYear ? <div className="hint">Ma jiro sanad-dugsiyeed active ah. Fadlan Admin ha abuuro Academic Year.</div> : <>
      <div className="hint">Current Academic Year: <strong>{academicYearLabel(activeYear)}</strong></div>
      <Field label="Next academic year"><input value={targetLabel} readOnly /></Field>
      <div className="hint">F1 → F2 → F3 → F4. F4 PASS → Graduated. FAIL → remains in current class. Passing mark: 50. Dallacsiin waxay dhacaysaa oo keliya marka ardaygu haysto 11-ka maado Final Average.</div>
      <div className="button-row"><button className="secondary-btn" disabled={busy} onClick={()=>run(true)}>Preview promotion</button><button className="primary-btn" disabled={busy} onClick={()=>{if(confirm(`Ma hubtaa inaad dhammeystirayso ${academicYearLabel(activeYear)} una gudbayso ${targetLabel}?`))run(false);}}>Apply promotion</button></div>
      {preview&&<pre className="result-pre">{JSON.stringify(preview,null,2)}</pre>}
    </>}
  </div>;
}

function Accounts({setNotice}) {
  const [form,setForm]=useState({full_name:"",role:"teacher",password:""});
  const [rows,setRows]=useState([]); const [teachers,setTeachers]=useState([]); const [assignments,setAssignments]=useState([]);
  const [assignment,setAssignment]=useState({teacher_id:"",class_name:"F1",subject_name:"English"});
  const [busy,setBusy]=useState(false);
  async function load(){
    const {data}=await supabase.from("profiles").select("id,login_id,full_name,role,active,created_at").neq("role","student").order("created_at",{ascending:false});setRows(data||[]);
    setTeachers((data||[]).filter(x=>x.role==="teacher"));
    const {data:a}=await supabase.from("teacher_assignments").select("*").order("class_name");setAssignments(a||[]);
  }
  useEffect(()=>{load();},[]);
  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error("Admin login-ka wuu dhacay. Fadlan mar kale gal.");
      }

      const { data, error } = await supabase.functions.invoke("create-user", {
        body: { action: "create_staff", ...form },
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) {
        let message = error.message || "Account creation failed.";
        try {
          const details = await error.context.clone().json();
          message = details.details || details.error || message;
        } catch {}
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);

      setNotice(`Account created. Login ID: ${data.login_id} — Password: ${data.password}`);
      setForm({ full_name: "", role: "teacher", password: "" });
      await load();
    } catch (error) {
      setNotice(error?.message || "Account creation failed.");
    } finally {
      setBusy(false);
    }
  }
  async function assign(e){e.preventDefault();if(!assignment.teacher_id){setNotice("Dooro macallin marka hore.");return;}const {error}=await supabase.from("teacher_assignments").insert(assignment);setNotice(error?error.message:"Teacher assignment saved.");if(!error)load();}
  return <div className="stack">
    <div className="two-col"><div className="panel form-panel"><h2>Create Staff Account</h2><p className="muted">Admin only. ID is generated automatically for staff.</p><form onSubmit={create} className="stack"><Field label="Full name"><input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></Field><Field label="Role"><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="teacher">Teacher</option><option value="student_affairs">Student Affairs</option><option value="financial">Financial</option></select></Field><Field label="Password (minimum 8 characters)"><input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></Field><button className="primary-btn" disabled={busy}>{busy?"Creating...":"Create account"}</button></form></div><div className="panel"><h2>Staff Accounts</h2><DataTable rows={rows} columns={["login_id","full_name","role","active"]}/></div></div>
    <div className="two-col"><div className="panel"><h2>Assign Teacher to Class & Subject</h2><form onSubmit={assign} className="stack"><Field label="Teacher"><select value={assignment.teacher_id} onChange={e=>setAssignment({...assignment,teacher_id:e.target.value})}><option value="">Select teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.full_name} ({t.login_id})</option>)}</select></Field><Field label="Class"><select value={assignment.class_name} onChange={e=>setAssignment({...assignment,class_name:e.target.value})}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Subject"><select value={assignment.subject_name} onChange={e=>setAssignment({...assignment,subject_name:e.target.value})}>{["English","Somali","Arabic","Islamic","History","Geography","Chemistry","Biology","Physics","Mathematics","ICT"].map(x=><option key={x}>{x}</option>)}</select></Field><button className="primary-btn">Save assignment</button></form></div><div className="panel"><h2>Current Teacher Assignments</h2><DataTable rows={assignments} columns={["class_name","subject_name","teacher_id"]}/></div></div>
  </div>;
}
function EnterMarks({profile,setNotice}) {
  const [assignments,setAssignments]=useState([]); const [students,setStudents]=useState([]);
  const [activeYear,setActiveYear]=useState(null);
  const [form,setForm]=useState({class_name:"F1",subject_name:"",exam_stage:"first_monthly"});
  const [marks,setMarks]=useState({}); const [busy,setBusy]=useState(false);
  useEffect(()=>{(async()=>{
    try { setActiveYear(await getActiveAcademicYear()); }
    catch(error) { setNotice(error.message); }
    const {data,error}=await supabase.from("teacher_assignments").select("*").eq("teacher_id",profile.id);
    if(error) setNotice(error.message);
    setAssignments(data||[]);
    if(data?.length){setForm(f=>({...f,class_name:data[0].class_name,subject_name:data[0].subject_name}));}
  })();},[profile.id]);
  useEffect(()=>{(async()=>{if(!form.class_name)return;const {data}=await supabase.from("students").select("id,class_name,profiles:profile_id(full_name,login_id)").eq("class_name",form.class_name);setStudents(data||[]);setMarks({});})();},[form.class_name]);
  const availableClasses=[...new Set(assignments.map(a=>a.class_name))];
  const availableSubjects=assignments.filter(a=>a.class_name===form.class_name).map(a=>a.subject_name);
  async function save(){
    setBusy(true);
    const max=form.exam_stage.includes("monthly")?20:80;
    if(!activeYear){setNotice("Academic Year active ah lama helin.");setBusy(false);return;}
    const rows=students.filter(s=>marks[s.id]!==undefined&&marks[s.id]!=="").map(s=>({student_id:s.id,teacher_id:profile.id,class_name:form.class_name,subject_name:form.subject_name,exam_stage:form.exam_stage,score:Number(marks[s.id]),academic_year_id:activeYear.id}));
    if(!rows.length){setNotice("Geli marks ugu yaraan hal arday.");setBusy(false);return;}
    if(rows.some(r=>r.score<0||r.score>max)){setNotice(`Marks waa inay u dhexeeyaan 0 iyo ${max}.`);setBusy(false);return;}
    const {error}=await supabase.from("mark_entries").upsert(rows,{onConflict:"student_id,subject_name,exam_stage,academic_year_id"});
    setBusy(false);setNotice(error?error.message:"Marks waa la kaydiyey.");
  }
  const max=form.exam_stage.includes("monthly")?20:80;
  return <div className="panel"><div className="panel-title"><div><h2>Enter Examination Marks</h2><p>Only classes and subjects assigned to your teacher account are available. Academic Year: {academicYearLabel(activeYear)}</p></div><ClipboardList/></div>
    {!assignments.length?<div className="hint">Weli laguma darin teacher assignment. La xiriir Admin si laguugu xilsaaro fasal iyo maado.</div>:<>
    <div className="toolbar"><Field label="Class"><select value={form.class_name} onChange={e=>setForm({...form,class_name:e.target.value,subject_name:""})}>{availableClasses.map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Subject"><select value={form.subject_name} onChange={e=>setForm({...form,subject_name:e.target.value})}>{availableSubjects.map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Exam stage"><select value={form.exam_stage} onChange={e=>setForm({...form,exam_stage:e.target.value})}><option value="first_monthly">First Monthly (20)</option><option value="midterm_exam">Midterm Exam (80)</option><option value="second_monthly">Second Monthly (20)</option><option value="final_exam">Final Exam (80)</option></select></Field></div>
    <div className="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Marks / {max}</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.profiles?.full_name}</td><td>{s.profiles?.login_id}</td><td><input className="score-input" type="number" min="0" max={max} value={marks[s.id]??""} onChange={e=>setMarks({...marks,[s.id]:e.target.value})}/></td></tr>)}</tbody></table></div>
    <button className="primary-btn" disabled={busy} onClick={save}>{busy?"Saving...":"Save marks"}</button></>}
  </div>;
}
function Examinations({setNotice}) {
  const [rows,setRows]=useState([]);
  const [activeYear,setActiveYear]=useState(null);
  async function load(){
    try {
      const year = await getActiveAcademicYear();
      setActiveYear(year);
      const {data,error}=await supabase.from("exam_publications").select("*")
        .eq("academic_year_id",year.id).order("created_at",{ascending:false});
      if(error) throw error;
      setRows(data||[]);
    } catch(error) { setNotice(error.message); }
  }
  useEffect(()=>{load();},[]);
  async function publish(class_name,stage){
    const {error}=await supabase.rpc("publish_exam_stage",{p_class_name:class_name,p_stage:stage});
    setNotice(error?error.message:`${stage} results published for ${class_name} (${academicYearLabel(activeYear)}).`);
    if(!error) load();
  }
  return <div className="panel"><div className="panel-title"><div><h2>Examination Publishing</h2><p>Academic Year: {academicYearLabel(activeYear)}. Admin publishes each stage after checking marks.</p></div><ClipboardList/></div><div className="publish-grid">{["F1","F2","F3","F4"].map(c=><div className="publish-card" key={c}><h3>{c}</h3>{[["first_monthly","First Monthly"],["midterm_exam","Midterm"],["second_monthly","Second Monthly"],["final_exam","Final"]].map(([v,l])=><button key={v} className="secondary-btn small" disabled={!activeYear} onClick={()=>publish(c,v)}>{l} <ChevronRight size={14}/></button>)}</div>)}</div><DataTable rows={rows} columns={["class_name","exam_stage","published","created_at"]}/></div>;
}

function Finance({page,setNotice,profile}) {
  const [students,setStudents]=useState([]);const [form,setForm]=useState({student_id:"",amount:"",payment_date:today(),description:"School fees",category:"school_fees"});const [rows,setRows]=useState([]);
  useEffect(()=>{(async()=>{const {data}=await supabase.from("students").select("id,profiles:profile_id(full_name,login_id)");setStudents(data||[]);const {data:r}=await supabase.from(page==="Expenses"?"expenses":"payments").select("*").order("created_at",{ascending:false}).limit(100);setRows(r||[]);})();},[page]);
  async function save(e){e.preventDefault();const table=page==="Expenses"?"expenses":"payments";const payload=page==="Expenses"?{amount:Number(form.amount),expense_date:form.payment_date,description:form.description,category:form.category,recorded_by:profile.id}:{student_id:form.student_id,amount:Number(form.amount),payment_date:form.payment_date,description:form.description,category:form.category,recorded_by:profile.id};const {error}=await supabase.from(table).insert(payload);setNotice(error?error.message:"Transaction saved.");if(!error){const {data}=await supabase.from(table).select("*").order("created_at",{ascending:false}).limit(100);setRows(data||[]);}}
  if(page==="Finance"||page==="Overview") return <div className="panel"><h2>Financial Management</h2><p>Record school fees, partial payments, expenses and outstanding balances.</p><div className="quick-grid"><div className="quick-card"><Wallet/><b>Payments</b><span>Record and view student payments</span></div><div className="quick-card"><Activity/><b>Expenses</b><span>Track school expenditure</span></div><div className="quick-card"><FileText/><b>Debts</b><span>Review unpaid balances</span></div></div></div>;
  if(page==="Student Debts") return <Debts students={students}/>;
  return <div className="two-col"><div className="panel form-panel"><h2>{page==="Expenses"?"Record Expense":"Record Student Payment"}</h2><form onSubmit={save} className="stack">{page!=="Expenses"&&<Field label="Student"><select required value={form.student_id} onChange={e=>setForm({...form,student_id:e.target.value})}><option value="">Select student</option>{students.map(s=><option value={s.id}>{s.profiles?.full_name} ({s.profiles?.login_id})</option>)}</select></Field>}<Field label="Amount"><input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></Field><Field label="Date"><input type="date" value={form.payment_date} onChange={e=>setForm({...form,payment_date:e.target.value})}/></Field><Field label="Category"><input value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></Field><Field label="Description"><input value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Field><button className="primary-btn">Save transaction</button></form></div><div className="panel"><h2>Recent transactions</h2><DataTable rows={rows} columns={["amount","category","description","payment_date"]}/></div></div>;
}

function Debts({students}) {const [fees,setFees]=useState([]);useEffect(()=>{(async()=>{const {data}=await supabase.from("student_fee_balances").select("*");setFees(data||[]);})();},[]);return <div className="panel"><h2>Student Debts</h2><p className="muted">Balances depend on fee assessments entered by school administration.</p><DataTable rows={fees} columns={["student_id","total_due","total_paid","balance"]}/></div>;}
function Results({rows,loading}) {
  const subjects = [
    "English", "Somali", "Arabic", "Islamic", "History", "Geography",
    "Chemistry", "Biology", "Physics", "Mathematics", "ICT"
  ];

  // Overall average uses ONLY one final_average score per subject.
  // Earlier exam stages are kept in the history table below and never counted here.
  const finalBySubject = new Map();
  [...rows]
    .filter(r => r.exam_stage === "final_average" && r.subject_name && r.score !== null && r.score !== undefined)
    .sort((a, b) => new Date(b.created_at || b.published_at || 0) - new Date(a.created_at || a.published_at || 0))
    .forEach(r => {
      if (!finalBySubject.has(r.subject_name)) finalBySubject.set(r.subject_name, r);
    });

  const completed = subjects.filter(subject => finalBySubject.has(subject));
  const allComplete = completed.length === subjects.length;
  const overallAverage = allComplete
    ? subjects.reduce((sum, subject) => sum + Number(finalBySubject.get(subject).score), 0) / subjects.length
    : null;

  return (
    <div className="stack">
      <div className="panel">
        <h2>My Final Results</h2>
        <p className="muted">Each subject is assessed separately. Overall average is calculated from the 11 subject final averages only.</p>
        {loading ? <p>Loading...</p> : <>
          <div className="hint">Subjects completed: {completed.length} / 11</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Subject</th><th>Final Average</th><th>Subject Result</th></tr></thead>
              <tbody>
                {subjects.map(subject => {
                  const result = finalBySubject.get(subject);
                  const score = result ? Number(result.score) : null;
                  return (
                    <tr key={subject}>
                      <td>{subject}</td>
                      <td>{score === null ? "Pending" : score.toFixed(2)}</td>
                      <td>{score === null ? "PENDING" : score >= 50 ? "PASS" : "FAIL"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="hint">
            <h3>Overall Result</h3>
            {allComplete ? <>
              <p>Overall Final Average: <strong>{overallAverage.toFixed(2)}</strong></p>
              <strong>{overallAverage >= 50 ? "PASS" : "FAIL"}</strong>
            </> : <>
              <p>Overall Final Average: Pending</p>
              <strong>PENDING</strong>
              <p>Waxaa la xisaabinayaa marka dhammaan 11-ka maado ay yeeshaan Final Average.</p>
            </>}
          </div>
          <div className="panel" style={{marginTop:16}}>
            <h3>Published Exam Records</h3>
            <p className="muted">Previous published stages are shown for reference; they are not included again in the overall final average.</p>
            <DataTable rows={rows} columns={["subject_name","exam_stage","score","published_at"]}/>
          </div>
        </>}
      </div>
    </div>
  );
}
function Classes(){return <div className="panel"><h2>Classes & Subjects</h2><div className="class-grid">{["F1","F2","F3","F4"].map(c=><div className="class-card"><b>{c}</b><span>Secondary class</span></div>)}</div><h3>School subjects</h3><div className="subject-grid">{["English","Somali","Arabic","Islamic","History","Geography","Chemistry","Biology","Physics","Mathematics","ICT"].map(s=><span className="subject-chip">{s}</span>)}</div></div>;}
function Reports({page}) {const [logs,setLogs]=useState([]);useEffect(()=>{if(page==="Audit Logs")supabase.from("audit_logs").select("*").order("created_at",{ascending:false}).limit(100).then(({data})=>setLogs(data||[]));},[page]);return <div className="panel"><h2>{page}</h2><p className="muted">{page==="Audit Logs"?"Recent system activity.":"School-wide reporting and performance summaries."}</p>{page==="Audit Logs"?<DataTable rows={logs} columns={["actor_id","action","table_name","record_id","created_at"]}/>:<div className="hint">Reports are built from student, attendance, examination and finance records. Export tools can be enabled after the first live data entry.</div>}</div>;}
function Announcements({role,setNotice}) {
  const [rows,setRows] = useState([]);
  const [form,setForm] = useState({title:"",body:""});
  const [saving,setSaving] = useState(false);
  const [loading,setLoading] = useState(true);

  // Only Admin and Student Affairs may publish. Students can view only.
  const canPublish = role === "admin" || role === "student_affairs";

  async function loadAnnouncements() {
    setLoading(true);
    const {data,error} = await supabase
      .from("announcements")
      .select("*")
      .order("created_at",{ascending:false});

    if (error) {
      setNotice(error.message);
      setLoading(false);
      return;
    }

    setRows(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadAnnouncements();
  }, []);

  async function save(e) {
    e.preventDefault();

    if (!canPublish || saving) return;

    const title = form.title.trim();
    const body = form.body.trim();

    if (!title || !body) {
      setNotice("Please enter both announcement title and message.");
      return;
    }

    setSaving(true);

    try {
      // The RLS policy requires created_by to equal the signed-in user's ID.
      const {data: {user}, error: userError} = await supabase.auth.getUser();

      if (userError || !user) {
        setNotice(userError?.message || "Your login session was not found. Please sign in again.");
        return;
      }

      const {error} = await supabase
        .from("announcements")
        .insert({
          title,
          body,
          created_by: user.id
        });

      if (error) {
        setNotice(error.message);
        return;
      }

      setForm({title:"",body:""});
      setNotice("Announcement published successfully.");
      await loadAnnouncements();
    } catch (error) {
      setNotice(error?.message || "Could not publish the announcement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={canPublish ? "two-col" : "panel"}>
      {canPublish && (
        <div className="panel">
          <h2>Create Announcement</h2>
          <p className="muted">Admin and Student Affairs can publish announcements. Students can only view them.</p>
          <form className="stack" onSubmit={save}>
            <Field label="Title">
              <input
                value={form.title}
                onChange={e=>setForm({...form,title:e.target.value})}
                required
                maxLength={160}
                disabled={saving}
              />
            </Field>
            <Field label="Message">
              <textarea
                value={form.body}
                onChange={e=>setForm({...form,body:e.target.value})}
                required
                disabled={saving}
              />
            </Field>
            <button className="primary-btn" type="submit" disabled={saving}>
              {saving ? "Publishing..." : "Publish announcement"}
            </button>
          </form>
        </div>
      )}
      <div className="panel">
        <h2>{canPublish ? "Published Notices" : "School Announcements"}</h2>
        {loading ? (
          <p className="empty">Loading announcements...</p>
        ) : !rows.length ? (
          <p className="empty">No announcements available.</p>
        ) : rows.map(x=>(
          <div className="notice-card" key={x.id || `${x.title}-${x.created_at}`}>
            <b>{x.title}</b>
            <p>{x.body}</p>
            <small>{x.created_at?.slice(0,10)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
function TeacherClasses({profile}) {const [rows,setRows]=useState([]);useEffect(()=>{supabase.from("teacher_assignments").select("*").eq("teacher_id",profile.id).then(({data})=>setRows(data||[]));},[]);return <div className="panel"><h2>My Assigned Classes</h2><DataTable rows={rows} columns={["class_name","subject_name"]}/></div>;}
function Placeholder({title,desc}) {return <div className="panel empty-panel"><div className="quick-icon"><Settings/></div><h2>{title}</h2><p>{desc}</p></div>;}
function DataTable({rows=[],columns=[]}) {return <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c}>{c.replaceAll("_"," ")}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||i}>{columns.map(c=><td key={c}>{typeof r[c]==="boolean"?(r[c]?"Yes":"No"):String(r[c]??"—")}</td>)}</tr>)}</tbody></table>{!rows.length&&<p className="empty">No records to display.</p>}</div>;}
