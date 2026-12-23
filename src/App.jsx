import { useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, CalendarDays, CheckCircle2, ChevronRight, ClipboardList,
  GraduationCap, LayoutDashboard, LogOut, Menu, Plus, RefreshCw, School,
  ShieldCheck, Users, Wallet, X, FileText, Bell, Settings, Search
} from "lucide-react";
import { supabase, loginEmail } from "./supabase";
import InstallAppButton from "./InstallAppButton";
const SCHOOL = "ABDALLA IBRAHIM SECONDARY SCHOOL";
const ROLES = {
  admin: "Admin",
  student: "Student",
  student_affairs: "Student Affairs",
  financial: "Financial",
  teacher: "Teacher"
};
const NAV = {
  admin: ["Overview", "Accounts", "Students", "Classes & Subjects", "Examinations", "Student Results", "Student Rankings", "Finance", "Promotion", "Announcements"],
  student: ["My Overview", "My Results", "My Attendance", "Announcements"],
  student_affairs: ["Overview", "Register Student", "Student Records", "Attendance", "Announcements"],
  financial: ["Overview", "Payments", "Payment Records", "Student Debts", "Reports"],
  teacher: ["Overview", "My Classes", "Enter Marks"]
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
      console.log("PROFILE ID:", data.id);
console.log("PROFILE ROLE:", data.role);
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
          <Dashboard role={role} page={page} profile={profile} setPage={setPage} setNotice={setNotice}/>
        </div>
        <footer>{SCHOOL} <span>•</span> School Management System</footer>
      </main>
      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)}/>}
    </div>
  );
}

function navIcon(label) {
  const map = { Overview:LayoutDashboard, "My Overview":LayoutDashboard, Accounts:ShieldCheck, Students:Users, "Student Records":Users, "Register Student":Plus, "Classes & Subjects":BookOpen, Examinations:ClipboardList, "Student Results":GraduationCap, "Student Rankings":GraduationCap, Attendance:CalendarDays, Finance:Wallet, "Record Payment":Wallet, "Payment Records":Wallet, Payments:Wallet, "Student Debts":Wallet, Reports:FileText, "Audit Logs":Activity, "My Results":GraduationCap, "My Attendance":CalendarDays, Announcements:Bell, "My Classes":Users, "Enter Marks":ClipboardList, Promotion:RefreshCw };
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

      <div className="login-brand">
        <div className="crest">
          <img
            src="/school-logo.png"
            alt="School Logo"
            style={{
              width: "70px",
              height: "70px",
              objectFit: "contain"
            }}
          />
        </div>
        <span>
          ABDALLA IBRAHIM<br />
          <b>SECONDARY SCHOOL</b>
        </span>
      </div>

      <div className="hero-copy"><div className="eyebrow">LEARN • LEAD • SUCCEED</div><h1>Welcome to your<br/><em>school community.</em></h1><p>A unified platform for students, teachers and school administration.</p></div>
      <div className="art-footer">AISS • SCHOOL MANAGEMENT SYSTEM</div>
    </div>
    <div className="login-panel">
      <div className="login-card">
        <div className="small-crest">
  <img
    src="/school-logo.png"
    alt="School Logo"
    style={{
      width: "38px",
      height: "38px",
      objectFit: "contain"
    }}
  />
</div>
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

function Dashboard({ role, page, profile, setPage, setNotice }) {
  const [stats, setStats] = useState({students:0,teachers:0,classes:4,payments:0,attendance:0});
  const [rows, setRows] = useState([]);
  const [publishedStage, setPublishedStage] = useState(null);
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
        setRows([]);
        setPublishedStage(null);
        const [studentResult, year] = await Promise.all([
          supabase.from("students").select("id,class_name").eq("profile_id",profile.id).single(),
          getActiveAcademicYear()
        ]);
        if (studentResult.error) throw studentResult.error;
        if (studentResult.data) {
          const { data: publications, error: publicationError } = await supabase
            .from("exam_publications").select("class_name,exam_stage,published,created_at")
            .eq("academic_year_id",year.id)
            .eq("class_name",studentResult.data.class_name)
            .eq("published",true);
          if (publicationError) throw publicationError;
          const stageOrder = { first_monthly:1, midterm_exam:2, second_monthly:3, final_exam:4 };
          const latest = (publications || [])
            .filter(p => stageOrder[p.exam_stage])
            .sort((a,b) => stageOrder[b.exam_stage] - stageOrder[a.exam_stage])[0] || null;
          setPublishedStage(latest);
          if (latest) {
            const {data,error} = await supabase.from("exam_results").select("*")
              .eq("student_id",studentResult.data.id)
              .eq("academic_year_id",year.id)
              .eq("exam_stage",latest.exam_stage)
              .order("created_at",{ascending:false});
            if (error) throw error;
            setRows(data||[]);
          }
        }
      }
    } catch (error) {
      if (role === "student" && page === "My Results") setNotice(error.message || "Natiijooyinka lama soo qaadi karin.");
    }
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
  if (page === "Student Results" && role === "admin") return <AdminStudentResults setNotice={setNotice}/>;
  if (page === "Student Rankings" && role === "admin") return <AdminStudentRankings/>;
  if (page === "Finance" || page === "Payments" || page === "Payment Records" || page === "Student Debts") return <Finance page={page} setNotice={setNotice} profile={profile} role={role}/>;
  if (page === "Reports" && role === "financial") return <FinancialReports setNotice={setNotice}/>;
  if (page === "My Results") return <Results rows={rows} loading={loading} publishedStage={publishedStage}/>;
  if (page === "Classes & Subjects") return <Classes/>;
  if (page === "Reports" || page === "Audit Logs") return <Reports page={page}/>;
  if (page === "Announcements") return <Announcements role={role} setNotice={setNotice}/>;
  if (page === "My Classes") return <TeacherClasses profile={profile}/>;
  return <Placeholder title={page} desc="Qaybtan waxay diyaar u tahay in lagu sii ballaariyo nidaamka." />;
}

function Overview({role,stats,profile,loading,setNotice}) {
  const cards = role==="admin" ? [["Total Students",stats.students,Users],["Teachers",stats.teachers,GraduationCap],["Classes",stats.classes,BookOpen],["Payments Recorded",money(stats.payments),Wallet]]
  : role==="student_affairs" ? [["Registered Students",stats.students,Users],["Attendance", "Daily records",CalendarDays],["Student Records","Manage",FileText]]
  : role==="financial" ? [["Total Payments",money(stats.payments),Wallet],["Transactions","View records",Activity]]
  : role==="teacher" ? [["Assigned Classes","View classes",BookOpen],["Marks Entry","Examinations",ClipboardList]]
  : [["My Profile",profile.full_name,Users],["My Student ID",profile.login_id,GraduationCap],["My Learning","Results",BookOpen]];
  return <><div className="welcome"><div><div className="eyebrow dark">YOUR WORKSPACE</div><h2>Welcome back, {profile.full_name?.split(" ")[0]}.</h2><p>Here is your {ROLES[role].toLowerCase()} workspace for {SCHOOL.toLowerCase()}.</p></div><div className="date-chip"><CalendarDays size={16}/>{new Date().toLocaleDateString()}</div><div style={{marginTop:"15px"}}>
  <InstallAppButton />
</div></div>
    <div className="stat-grid">{cards.map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={19}/></div><strong>{loading?"…":value}</strong><small>Current school records</small></div>)}</div>
    <div className="section-heading"><div><h3>Quick access</h3><p>Choose a section from the menu to continue.</p></div></div>
    <div className="quick-grid">{(role==="admin"?["Accounts","Students","Examinations","Student Results","Student Rankings","Promotion"]:role==="student_affairs"?["Register Student","Student Records","Attendance"]:role==="financial"?["Payments","Payment Records","Student Debts","Reports"]:role==="teacher"?["My Classes","Enter Marks"]:["My Results","My Attendance","Announcements"]).map(x=><div className="quick-card" key={x} role="button" tabIndex={0} onClick={()=>setPage(x)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setPage(x);}}}><div className="quick-icon">{navIcon(x)}</div><b>{x}</b><span>Open section <ChevronRight size={14}/></span></div>)}</div>
  </>;
}

function RegisterStudent({setNotice,onDone}) {
  const [form,setForm]=useState({full_name:"",gender:"",class_name:"F1",admission_year:String(new Date().getFullYear()),password:"",fee_exempt:false});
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
      if (form.fee_exempt && data?.login_id) {
        const {data: prof, error: pe} = await supabase.from("profiles").select("id").eq("login_id", data.login_id).single();
        if (pe) throw new Error("Ardayga waa la diiwaangeliyey, balse FREE lama dejin: " + pe.message);
        const {data: st, error: se} = await supabase.from("students").select("id").eq("profile_id", prof.id).single();
        if (se) throw new Error("Ardayga waa la diiwaangeliyey, balse FREE lama dejin: " + se.message);
        const {error: fe} = await supabase.rpc("set_student_fee_exempt", {p_student_id:st.id,p_fee_exempt:true});
        if (fe) throw fe;
      }
      setCreated(data); setForm({full_name:"",gender:"",class_name:"F1",admission_year:String(new Date().getFullYear()),password:"",fee_exempt:false});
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
      <Field label="Monthly school fee"><select value={form.fee_exempt?"free":"normal"} onChange={e=>setForm({...form,fee_exempt:e.target.value==="free"})}><option value="normal">Normal fee</option><option value="free">FREE (fee waived)</option></select></Field>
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
      active:student.profiles?.active===true,
      fee_exempt:student.fee_exempt===true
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
    if (!error) { const {error: feeError}=await supabase.rpc("set_student_fee_exempt",{p_student_id:editing.id,p_fee_exempt:editing.fee_exempt}); if (feeError) { setSaving(false); alert("Xogta waa la cusboonaysiiyey, balse FREE lama beddelin: "+feeError.message); return; } }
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
        <Field label="Monthly school fee"><select value={editing.fee_exempt?"free":"normal"} onChange={e=>setEditing({...editing,fee_exempt:e.target.value==="free"})}><option value="normal">Normal fee</option><option value="free">FREE (fee waived)</option></select></Field>
        <Field label="Account status"><select value={editing.active?"active":"inactive"} onChange={e=>setEditing({...editing,active:e.target.value==="active"})}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
        <div className="form-actions"><button type="button" className="secondary-btn" disabled={saving} onClick={()=>setEditing(null)}>Cancel</button><button className="primary-btn" disabled={saving}>{saving?"Saving...":"Save changes"}</button></div>
      </form>
    </div>}
  </div>;
}

function Attendance({role,profile,setNotice}) {
  const [students,setStudents]=useState([]);
  const [date,setDate]=useState(today());
  const [className,setClassName]=useState("F1");
  const [records,setRecords]=useState({});
  const [loading,setLoading]=useState(true);
  const [existing,setExisting]=useState([]);
  useEffect(()=>{(async()=>{
    if(role==="admin"){
      const {data}=await supabase.from("attendance").select("attendance_date,status,student_id").order("attendance_date",{ascending:false}).limit(100);
      setExisting(data||[]); setLoading(false); return;
    }
    if(role!=="student_affairs") return;
    setLoading(true);
    const {data,error}=await supabase.from("students").select("id,class_name,profiles:profile_id(id,full_name,login_id)").eq("class_name",className).order("class_name");
    if(error){setNotice(error.message);setStudents([]);setRecords({});setLoading(false);return;}
    const classStudents=data||[];
    setStudents(classStudents);
    const ids=classStudents.map(x=>x.id);
    if(ids.length){
      const {data:attendanceRows,error:attendanceError}=await supabase.from("attendance").select("student_id,status").eq("attendance_date",date).in("student_id",ids);
      if(attendanceError) setNotice(attendanceError.message);
      const next={}; (attendanceRows||[]).forEach(x=>{next[x.student_id]=x.status;}); setRecords(next);
    } else setRecords({});
    setLoading(false);
  })();},[role,className,date]);
  async function save() {
    const rows=students.filter(s=>records[s.id]).map(s=>({student_id:s.id,attendance_date:date,status:records[s.id],recorded_by:profile.id}));
    if(!rows.length){setNotice("Fasalkan wax xaad ah lama dooran.");return;}
    const {error}=await supabase.from("attendance").upsert(rows,{onConflict:"student_id,attendance_date"});
    setNotice(error?error.message:`Xaadinta fasalka ${className} waa la kaydiyey.`);
  }
  if(role==="student") return <MyAttendance profile={profile}/>;
  if(role==="admin") return <div className="panel"><div className="panel-title"><div><h2>Attendance Overview</h2><p>Admin can view attendance records. Only Student Affairs records attendance.</p></div><CalendarDays/></div><DataTable rows={existing} columns={["attendance_date","student_id","status"]}/></div>;
  return <div className="panel"><div className="panel-title"><div><h2>Student Attendance</h2><p>Fasal kasta gooni ayaa loo xaadirinayaa. Dooro fasalka iyo taariikhda.</p></div><CalendarDays/></div>
    <div className="form-grid">
      <Field label="Select class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c} value={c}>{c}</option>)}</select></Field>
      <Field label="Attendance date"><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></Field>
    </div>
    <div className="hint">Fasalka hadda la doortay: <b>{className}</b> — {students.length} arday.</div>
    {loading?<p className="empty">Loading students...</p>:students.length===0?<p className="empty">Fasalkan arday kama diiwaangashana.</p>:<div className="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Class</th><th>Attendance</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.profiles?.full_name}</td><td>{s.profiles?.login_id}</td><td>{s.class_name}</td><td><select value={records[s.id]||""} onChange={e=>setRecords(prev=>({...prev,[s.id]:e.target.value}))}><option value="">Choose</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></td></tr>)}</tbody></table></div>}
    <button className="primary-btn" onClick={save} disabled={loading||students.length===0}>Save {className} attendance <CheckCircle2 size={17}/></button>
  </div>;
}
function MyAttendance({profile}) {
  const [rows,setRows]=useState([]);
  useEffect(()=>{(async()=>{const {data:st}=await supabase.from("students").select("id").eq("profile_id",profile.id).single();if(st){const {data}=await supabase.from("attendance").select("*").eq("student_id",st.id).order("attendance_date",{ascending:false}).limit(100);setRows(data||[]);}})();},[]);
  return <div className="panel"><h2>My Attendance</h2><DataTable rows={rows} columns={["attendance_date","status"]}/></div>;
}

function Promotion({setNotice}) {
  const [activeYear, setActiveYear] = useState(null);
  const [academicYears, setAcademicYears] = useState([]);
  const [targetYear, setTargetYear] = useState("");
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState(null);
  const [loading,setLoading]=useState(true);

  async function loadAcademicYears() {
    const { data, error } = await supabase
      .from("academic_years")
      .select("id,year,end_year,year_label,active")
      .order("year", { ascending: false });
    if (error) throw error;
    const rows = data || [];
    setAcademicYears(rows);
    const current = rows.find(y => y.active === true) || null;
    setActiveYear(current);
    if (current) setTargetYear(String(Number(current.year) + 1));
    return rows;
  }

  useEffect(() => {
    (async () => {
      try {
        await loadAcademicYears();
      } catch (error) {
        setNotice(error.message);
      } finally { setLoading(false); }
    })();
  }, []);

  async function makeActive(id) {
    if (!confirm("Ma hubtaa inaad sannad-dugsiyeedkan ka dhigeyso Active?")) return;
    setBusy(true);
    try {
      // Set the selected year active first, then turn off all other years.
      const { error: activateError } = await supabase
        .from("academic_years").update({ active: true }).eq("id", id);
      if (activateError) throw activateError;
      const { error: deactivateError } = await supabase
        .from("academic_years").update({ active: false }).neq("id", id);
      if (deactivateError) throw deactivateError;
      await loadAcademicYears();
      setNotice("Academic Year-ka waa la hawlgeliyey (Active). ");
    } catch (error) {
      setNotice("Academic Year lama beddeli karin: " + error.message);
      try { await loadAcademicYears(); } catch (_) {}
    } finally { setBusy(false); }
  }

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
      try { await loadAcademicYears(); }
      catch (e) { setNotice(e.message); }
    }
  }

  const targetLabel = targetYear ? `${targetYear}/${Number(targetYear)+1}` : "—";
  return <div className="panel form-panel"><div className="panel-title"><div><h2>Academic Year Promotion</h2><p>PASS students advance; FAIL students repeat their class.</p></div><RefreshCw/></div>
    <div className="panel" style={{marginBottom:18}}>
      <div className="panel-title"><div><h3>Academic Year Management</h3><p>Dooro sannadka dugsiga ee hadda shaqaynaya (Active).</p></div><CalendarDays/></div>
      {loading ? <p className="empty">Loading academic years...</p> : academicYears.length === 0 ? <div className="hint">Weli ma jiro Academic Year la diiwaangeliyey. Hubi jadwalka academic_years ee database-ka.</div> :
        <div className="table-wrap"><table><thead><tr><th>Academic Year</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {academicYears.map(y=><tr key={y.id}><td>{academicYearLabel(y)}</td><td><strong>{y.active ? "ACTIVE" : "INACTIVE"}</strong></td><td>{y.active ? <span className="hint">Current year</span> : <button className="secondary-btn" disabled={busy} onClick={()=>makeActive(y.id)}>Make Active</button>}</td></tr>)}
        </tbody></table></div>}
    </div>
    {loading ? <p className="empty">Loading academic year...</p> : !activeYear ? <div className="hint">Ma jiro Academic Year active ah. Liiska kore ka dooro sannadka saxda ah oo riix Make Active.</div> : <>
      <div className="hint">Current Academic Year: <strong>{academicYearLabel(activeYear)}</strong> — <strong>ACTIVE</strong></div>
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
  useEffect(()=>{
    (async()=>{
      try {
        setActiveYear(await getActiveAcademicYear());

        const {data:{user},error:userError} =
          await supabase.auth.getUser();

        const {data,error} = await supabase
          .from("teacher_assignments")
          .select("*")
          .eq("teacher_id",user?.id);

        if(error){
          setAssignments([]);
          return;
        }

        const rows=data||[];
        setAssignments(rows);

        if(rows.length){
          const firstClass=rows[0].class_name;
          const firstSubject=rows.find(
            a=>a.class_name===firstClass
          )?.subject_name || "";

          setForm(f=>({
            ...f,
            class_name:firstClass,
            subject_name:firstSubject
          }));
        }

      } catch(error) {
        setNotice(error.message);
      }
    })();
  },[profile.id]);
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
    if(!form.subject_name){
      setNotice("Fadlan dooro Subject.");
      setBusy(false);
      return;
    }

    const assigned=assignments.some(a =>
      a.teacher_id===profile.id &&
      a.class_name===form.class_name &&
      a.subject_name===form.subject_name
    );

    if(!assigned){
      setNotice("Ma lihid fasalka iyo maaddadan.");
      setBusy(false);
      return;
    }

    const {error}=await supabase
      .from("mark_entries")
      .upsert(rows,{
        onConflict:"student_id,subject_name,exam_stage,academic_year_id"
      });

    setBusy(false);
    setNotice(error?error.message:"Marks waa la kaydiyey.");
  }
  const max=form.exam_stage.includes("monthly")?20:80;
  return <div className="panel"><div className="panel-title"><div><h2>Enter Examination Marks</h2><p>Only classes and subjects assigned to your teacher account are available. Academic Year: {academicYearLabel(activeYear)}</p></div><ClipboardList/></div>
    {!assignments.length?<div className="hint">Weli laguma darin teacher assignment. La xiriir Admin si laguugu xilsaaro fasal iyo maado.</div>:<>
    <div className="toolbar"><Field label="Class">
  <select
    value={form.class_name}
    onChange={e=>{
      const className=e.target.value;

      const firstSubject=assignments.find(
        a=>a.class_name===className
      )?.subject_name || "";

      setForm(f=>({
        ...f,
        class_name:className,
        subject_name:firstSubject
      }));
    }}
  >
    {availableClasses.map(x=>(
      <option key={x} value={x}>{x}</option>
    ))}
  </select>
</Field><Field label="Subject">
  <select
    value={form.subject_name}
    onChange={e=>setForm(f=>({
      ...f,
      subject_name:e.target.value
    }))}
  >
    {availableSubjects.map(x=>(
      <option key={x} value={x}>{x}</option>
    ))}
  </select>
</Field><Field label="Exam stage"><select value={form.exam_stage} onChange={e=>setForm({...form,exam_stage:e.target.value})}><option value="first_monthly">First Monthly (20)</option><option value="midterm_exam">Midterm Exam (80)</option><option value="second_monthly">Second Monthly (20)</option><option value="final_exam">Final Exam (80)</option></select></Field></div>
    <div className="table-wrap"><table><thead><tr><th>Student</th><th>ID</th><th>Marks / {max}</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.profiles?.full_name}</td><td>{s.profiles?.login_id}</td><td><input className="score-input" type="number" min="0" max={max} value={marks[s.id]??""} onChange={e=>setMarks({...marks,[s.id]:e.target.value})}/></td></tr>)}</tbody></table></div>
    <button className="primary-btn" disabled={busy} onClick={save}>{busy?"Saving...":"Save marks"}</button></>}
  </div>;
}
function Examinations({setNotice}) {
  const [rows,setRows]=useState([]);
  const [activeYear,setActiveYear]=useState(null);
  const [className,setClassName]=useState("F1");
  const [stage,setStage]=useState("first_monthly");
  const [progress,setProgress]=useState({students:0,entered:0,complete:0,subjectCounts:{}});
  const [checking,setChecking]=useState(false);
  const subjects=["English","Somali","Arabic","Islamic","History","Geography","Chemistry","Biology","Physics","Mathematics","ICT"];
  const stages=[["first_monthly","First Monthly"],["midterm_exam","Midterm"],["second_monthly","Second Monthly"],["final_exam","Final"]];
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
  async function loadProgress(){
    if(!activeYear)return;
    setChecking(true);
    try {
      const {data:students,error:studentError}=await supabase.from("students").select("id").eq("class_name",className);
      if(studentError)throw studentError;
      const ids=(students||[]).map(x=>x.id);
      if(!ids.length){setProgress({students:0,entered:0,complete:0,subjectCounts:{}});setChecking(false);return;}
      const {data:marks,error:marksError}=await supabase.from("mark_entries").select("student_id,subject_name,score")
        .eq("academic_year_id",activeYear.id).eq("exam_stage",stage).in("student_id",ids);
      if(marksError)throw marksError;
      const valid=(marks||[]).filter(m=>m.score!==null&&m.score!==undefined&&m.score!=="");
      const subjectCounts={};
      subjects.forEach(subject=>{subjectCounts[subject]=new Set(valid.filter(m=>m.subject_name===subject).map(m=>m.student_id)).size;});
      const perStudent={};
      valid.forEach(m=>{if(!perStudent[m.student_id])perStudent[m.student_id]=new Set();perStudent[m.student_id].add(m.subject_name);});
      setProgress({students:ids.length,entered:valid.length,complete:ids.filter(id=>(perStudent[id]?.size||0)===subjects.length).length,subjectCounts});
    } catch(error){setNotice(error.message);}
    setChecking(false);
  }
  useEffect(()=>{load();},[]);
  useEffect(()=>{loadProgress();},[activeYear,className,stage]);
  async function publish(){
    const {error}=await supabase.rpc("publish_exam_stage",{p_class_name:className,p_stage:stage});
    setNotice(error?error.message:`${stage} results published for ${className} (${academicYearLabel(activeYear)}).`);
    if(!error) load();
  }
  const enteredSubjects=subjects.filter(s=>(progress.subjectCounts[s]||0)>0).length;
  const published=rows.some(r=>r.class_name===className&&r.exam_stage===stage&&r.published);
  return <div className="stack">
    <div className="panel"><div className="panel-title"><div><h2>Examination Publishing</h2><p>Academic Year: {academicYearLabel(activeYear)}. Hubi inta maado ee marks-kooda la soo geliyey ka hor publish.</p></div><ClipboardList/></div>
      <div className="form-grid">
        <Field label="Class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Exam stage"><select value={stage} onChange={e=>setStage(e.target.value)}>{stages.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
      </div>
      <div className="stat-grid" style={{marginTop:16}}>
        <div className="stat-card"><span>Maadooyinka la soo geliyey</span><strong>{checking?"…":`${enteredSubjects} / 11`}</strong></div>
        <div className="stat-card"><span>Maadooyinka aan weli la gelin</span><strong>{checking?"…":`${11-enteredSubjects} / 11`}</strong></div>
        <div className="stat-card"><span>Marks la geliyey</span><strong>{checking?"…":`${progress.entered} / ${progress.students*11}`}</strong></div>
        <div className="stat-card"><span>Arday dhammeystiray 11-ka maado</span><strong>{checking?"…":`${progress.complete} / ${progress.students}`}</strong></div>
      </div>
      <div className="table-wrap" style={{marginTop:14}}><table><thead><tr><th>Maadada</th><th>Arday marks loo geliyey</th><th>Xaalad</th></tr></thead><tbody>{subjects.map(subject=>{const count=progress.subjectCounts[subject]||0;return <tr key={subject}><td>{subject}</td><td>{count} / {progress.students}</td><td>{count===progress.students&&progress.students>0?"Dhammeystiran":count>0?"Qayb ahaan":"Weli lama gelin"}</td></tr>;})}</tbody></table></div>
      {published?<p className="hint">Imtixaankan hore ayaa loo publish-gareeyey fasalkan.</p>:<button className="primary-btn" disabled={!activeYear||checking||progress.students===0} onClick={publish}>Publish {stages.find(x=>x[0]===stage)?.[1]} — {className}</button>}
    </div>
    <div className="panel"><h3>Publication History</h3><DataTable rows={rows} columns={["class_name","exam_stage","published","created_at"]}/></div>
  </div>;
}

function Finance({page,setNotice,profile,role}) {
  const [students,setStudents]=useState([]),[months,setMonths]=useState([]),[feeRows,setFeeRows]=useState([]);
  const [fee,setFee]=useState(""),[className,setClassName]=useState("F1"),[monthId,setMonthId]=useState(""),[search,setSearch]=useState("");
  const [selected,setSelected]=useState(null),[amount,setAmount]=useState(""),[payDate,setPayDate]=useState(today()),[busy,setBusy]=useState(false);
  const [academicYears,setAcademicYears]=useState([]),[yearId,setYearId]=useState(""),[monthDate,setMonthDate]=useState(today().slice(0,7)+"-01"),[monthLabel,setMonthLabel]=useState("");
  const [history,setHistory]=useState([]);
  const isAdmin=role==="admin";
  async function loadBase(){
    const [{data:st,error:se},{data:ms},{data:setting},{data:ys},{data:payHistory}] = await Promise.all([
      supabase.from("students").select("id,class_name,fee_exempt,profiles:profile_id(full_name,login_id,active)").order("class_name"),
      supabase.from("fee_months").select("id,academic_year_id,month_start,month_label,is_open,academic_years:academic_year_id(year_label,year,end_year)").order("month_start",{ascending:false}),
      supabase.from("school_fee_settings").select("monthly_fee").eq("id",1).maybeSingle(),
      supabase.from("academic_years").select("id,year_label,year,end_year,active").order("year",{ascending:false}),
      supabase.from("payments").select("amount,payment_date,receipt_no,description,monthly_fee_id").not("monthly_fee_id","is",null).order("created_at",{ascending:false}).limit(50)
    ]);
    if(se) setNotice(se.message);
    setStudents(st||[]);setMonths(ms||[]);setFee(setting?.monthly_fee??"");setAcademicYears(ys||[]);setHistory(payHistory||[]);
    const active=(ys||[]).find(y=>y.active);if(active)setYearId(active.id);
  }
  async function loadMonthRows(id){
    if(!id){setFeeRows([]);return;}
    const {data,error}=await supabase.from("student_monthly_fees").select("id,student_id,fee_amount,is_free,students:student_id(id,class_name,profiles:profile_id(full_name,login_id)),payments(amount,payment_date,receipt_no,description)").eq("fee_month_id",id);
    if(error){setNotice(error.message);return;}setFeeRows(data||[]);
  }
  useEffect(()=>{loadBase();},[]);
  useEffect(()=>{if(monthId)loadMonthRows(monthId);},[monthId]);
  const selectedMonth=months.find(m=>m.id===monthId);
  const filteredStudents=students.filter(s=>s.class_name===className && `${s.profiles?.full_name||""} ${s.profiles?.login_id||""}`.toLowerCase().includes(search.toLowerCase()));
  const rows=feeRows.filter(r=>r.students?.class_name===className && `${r.students?.profiles?.full_name||""} ${r.students?.profiles?.login_id||""}`.toLowerCase().includes(search.toLowerCase())).map(r=>({...r,paid:(r.payments||[]).reduce((n,x)=>n+Number(x.amount||0),0)}));
  async function setGlobalFee(e){e.preventDefault();setBusy(true);const {error}=await supabase.rpc("set_school_monthly_fee",{p_monthly_fee:Number(fee)});setBusy(false);setNotice(error?error.message:"Lacagta billaha ah waa la dejiyey.");}
  async function openMonth(e){e.preventDefault();setBusy(true);try{const yr=academicYears.find(y=>y.id===yearId);if(!yr)throw new Error("Dooro sannad-dugsiyeedka.");const d=new Date(monthDate+"T00:00:00");const label=monthLabel.trim()||d.toLocaleDateString("en-US",{month:"long",year:"numeric"});const {error}=await supabase.rpc("open_school_fee_month",{p_academic_year_id:yearId,p_month_start:monthDate,p_month_label:label});if(error)throw error;setNotice("Bisha dugsiga waa la furay, khidmadahana waa la sameeyey.");await loadBase();}catch(err){setNotice(err.message);}setBusy(false);}
  async function savePayment(e){e.preventDefault();if(!selected)return;setBusy(true);const {error}=await supabase.rpc("record_monthly_fee_payment",{p_monthly_fee_id:selected.id,p_amount:Number(amount),p_payment_date:payDate,p_description:"Monthly school fee"});setBusy(false);if(error){setNotice(error.message);return;}setNotice("Lacag-bixinta waa la diiwaangeliyey.");setAmount("");setSelected(null);await loadMonthRows(monthId);const {data:h}=await supabase.from("payments").select("amount,payment_date,receipt_no,description,monthly_fee_id").not("monthly_fee_id","is",null).order("created_at",{ascending:false}).limit(50);setHistory(h||[]);}
  if(page==="Finance") return <div className="stack">
    <div className="panel"><h2>School Monthly Fee Settings</h2><p className="muted">Admin-ku hal mar ayuu dejinayaa lacagta billaha ah. Bisha la furo oo keliya ayaa lacag lagu xisaabinayaa.</p><form className="form-grid" onSubmit={setGlobalFee}><Field label="Monthly fee (USD)"><input type="number" min="0" step="0.01" required value={fee} onChange={e=>setFee(e.target.value)} disabled={!isAdmin}/></Field>{isAdmin&&<div className="form-actions"><button className="primary-btn" disabled={busy}>Save monthly fee</button></div>}</form><p className="hint">Current monthly fee: <b>{fee===""?"Not configured":"$"+money(fee)}</b></p></div>
    {isAdmin&&<div className="panel"><h2>Open a School Month</h2><p className="muted">Fur bilaha dugsigu shaqaynayo oo keliya. Markaad furto, fee-ga bishaas ayaa loo sameynayaa ardayda markaas Normal ah; FREE laguma dallacayo.</p><form className="form-grid" onSubmit={openMonth}><Field label="Academic year"><select required value={yearId} onChange={e=>setYearId(e.target.value)}><option value="">Select year</option>{academicYears.map(y=><option key={y.id} value={y.id}>{y.year_label||`${y.year}/${y.end_year}`}</option>)}</select></Field><Field label="Month"><input type="date" required value={monthDate} onChange={e=>setMonthDate(e.target.value.slice(0,7)+"-01")}/></Field><Field label="Month label (optional)"><input value={monthLabel} onChange={e=>setMonthLabel(e.target.value)} placeholder="e.g. January 2027"/></Field><div className="form-actions"><button className="primary-btn" disabled={busy}>Open month & assess fees</button></div></form></div>}
    <div className="panel"><h2>Opened Fee Months</h2><DataTable rows={months} columns={["month_label","month_start","is_open"]}/></div>
  </div>;
  if(page==="Payments") return <div className="panel"><div className="panel-title"><div><h2>Monthly Payment Status</h2><p className="muted">Dooro class-ka, kadib bisha. FREE, Paid, Partially Paid iyo Unpaid ayaa la muujinayaa.</p></div><Wallet/></div><div className="form-grid"><Field label="Class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Month"><select value={monthId} onChange={e=>setMonthId(e.target.value)}><option value="">Select month</option>{months.map(m=><option key={m.id} value={m.id}>{m.month_label}</option>)}</select></Field><Field label="Search student"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Student ID or name"/></Field></div>{!monthId?<p className="empty">Dooro bisha si loo arko xaaladda lacag-bixinta.</p>:<div className="table-wrap"><table><thead><tr><th>Student ID</th><th>Name</th><th>Due</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead><tbody>{rows.map(r=>{const bal=Math.max(0,Number(r.fee_amount)-r.paid);const status=r.is_free?"FREE":bal===0?"Paid":r.paid>0?"Partially Paid":"Unpaid";return <tr key={r.id}><td>{r.students?.profiles?.login_id}</td><td>{r.students?.profiles?.full_name}</td><td>${money(r.fee_amount)}</td><td>${money(r.paid)}</td><td>${money(bal)}</td><td><span className="pill">{status}</span></td></tr>;})}</tbody></table>{!rows.length&&<p className="empty">Ma jiraan arday/bishaas la diiwaangeliyey fasalkan.</p>}</div>}</div>;
  if(page==="Payment Records") return <div className="two-col"><div className="panel form-panel"><h2>Record Actual Payment</h2><p className="muted">Raadi ardayga, dooro bisha, kadib geli lacagta dhab ahaan la bixiyey.</p><div className="stack"><Field label="Class"><select value={className} onChange={e=>{setClassName(e.target.value);setSelected(null);}}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Search student by ID/name"><input value={search} onChange={e=>setSearch(e.target.value)}/></Field><Field label="Month"><select value={monthId} onChange={e=>{setMonthId(e.target.value);setSelected(null);}}><option value="">Select month</option>{months.filter(m=>m.is_open).map(m=><option key={m.id} value={m.id}>{m.month_label}</option>)}</select></Field></div><div className="stack" style={{marginTop:14}}>{filteredStudents.map(st=>{const fr=feeRows.find(x=>x.student_id===st.id);return <button type="button" key={st.id} className="secondary-btn" onClick={()=>setSelected(fr||null)} disabled={!fr||fr.is_free}>{st.profiles?.full_name} ({st.profiles?.login_id}) {fr?.is_free?"— FREE":!fr?"— Not assessed":"— Select"}</button>;})}</div>{selected&&<form onSubmit={savePayment} className="stack" style={{marginTop:16}}><div className="hint">Remaining: ${money(Math.max(0,Number(selected.fee_amount)-(selected.payments||[]).reduce((n,x)=>n+Number(x.amount||0),0)))}</div><Field label="Amount actually received"><input type="number" min="0.01" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)}/></Field><Field label="Payment date"><input type="date" value={payDate} onChange={e=>setPayDate(e.target.value)}/></Field><button className="primary-btn" disabled={busy}>Save payment & create receipt</button></form>}</div><div className="panel"><h2>Recent Payment Records</h2><DataTable rows={history} columns={["amount","payment_date","receipt_no","description"]}/><p className="muted">Receipt number is generated automatically when a payment is saved.</p></div></div>;
  if(page==="Student Debts") return <StudentMonthlyDebts students={students} months={months}/>;
  return <div className="panel"><h2>Financial</h2><p>Choose a financial section from the menu.</p></div>;
}
function StudentMonthlyDebts({students,months}){
 const [items,setItems]=useState([]),[q,setQ]=useState(""),[className,setClassName]=useState("F1");
 useEffect(()=>{(async()=>{const {data,error}=await supabase.from("student_monthly_fees").select("id,student_id,fee_amount,is_free,fee_months:fee_month_id(id,month_label,month_start),students:student_id(class_name,profiles:profile_id(full_name,login_id)),payments(amount)");if(error)console.error(error);setItems(data||[]);})();},[]);
 const filtered=items.filter(x=>x.students?.class_name===className&&(`${x.students?.profiles?.full_name||""} ${x.students?.profiles?.login_id||""}`).toLowerCase().includes(q.toLowerCase()));
 const byStudent=new Map();filtered.forEach(x=>{const k=x.student_id;const v=byStudent.get(k)||{name:x.students?.profiles?.full_name,id:x.students?.profiles?.login_id,due:0,paid:0,months:[]};const paid=(x.payments||[]).reduce((a,p)=>a+Number(p.amount||0),0);v.due+=Number(x.fee_amount||0);v.paid+=paid;v.months.push({month:x.fee_months?.month_label,due:Number(x.fee_amount||0),paid,balance:Math.max(0,Number(x.fee_amount||0)-paid)});byStudent.set(k,v);});
 return <div className="panel"><h2>Student Monthly Debts</h2><p className="muted">Wadarta deynta bilaha la furay; FREE laguma darin.</p><div className="form-grid"><Field label="Class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Search"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Student ID or name"/></Field></div><div className="table-wrap"><table><thead><tr><th>Student ID</th><th>Name</th><th>Total Due</th><th>Total Paid</th><th>Balance</th></tr></thead><tbody>{[...byStudent.entries()].map(([id,v])=><tr key={id}><td>{v.id}</td><td>{v.name}</td><td>${money(v.due)}</td><td>${money(v.paid)}</td><td><b>${money(Math.max(0,v.due-v.paid))}</b></td></tr>)}</tbody></table></div></div>;
}
function FinancialReports({setNotice}){
 const [rows,setRows]=useState([]),[students,setStudents]=useState([]),[months,setMonths]=useState([]),[className,setClassName]=useState("F1"),[monthId,setMonthId]=useState(""),[studentId,setStudentId]=useState("");
 useEffect(()=>{(async()=>{const [{data:s},{data:m},{data:r}]=await Promise.all([supabase.from("students").select("id,class_name,profiles:profile_id(full_name,login_id)"),supabase.from("fee_months").select("id,month_label,month_start").order("month_start"),supabase.from("student_monthly_fees").select("id,student_id,fee_amount,is_free,fee_months:fee_month_id(id,month_label,month_start),students:student_id(class_name,profiles:profile_id(full_name,login_id)),payments(amount,payment_date,receipt_no)")]);setStudents(s||[]);setMonths(m||[]);setRows(r||[]);})();},[]);
 const list=rows.filter(r=>r.students?.class_name===className&&(!monthId||r.fee_months?.id===monthId)&&(!studentId||r.student_id===studentId)&&!r.is_free).map(r=>{const paid=(r.payments||[]).reduce((n,p)=>n+Number(p.amount||0),0);return {...r,paid,balance:Math.max(0,Number(r.fee_amount)-paid)};}).filter(r=>r.balance>0);
 const print=()=>window.print();
 return <div className="panel"><div className="panel-title"><div><h2>Monthly Fee Reports</h2><p className="muted">Liiska ardayda lagu leeyahay iyo bilaha aan si buuxda loo bixin.</p></div><FileText/></div><div className="form-grid"><Field label="Class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Month"><select value={monthId} onChange={e=>setMonthId(e.target.value)}><option value="">All months</option>{months.map(m=><option key={m.id} value={m.id}>{m.month_label}</option>)}</select></Field><Field label="Student"><select value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">All debtors</option>{students.filter(s=>s.class_name===className).map(s=><option key={s.id} value={s.id}>{s.profiles?.login_id} — {s.profiles?.full_name}</option>)}</select></Field><div className="form-actions"><button className="primary-btn" onClick={print}>Print report</button></div></div><div id="print-area"><h3>{studentId?"Individual Student Fee Report":"Students with Outstanding School Fees"}</h3><div className="table-wrap"><table><thead><tr><th>Student ID</th><th>Student</th><th>Month</th><th>Due</th><th>Paid</th><th>Balance</th></tr></thead><tbody>{list.map(r=><tr key={r.id}><td>{r.students?.profiles?.login_id}</td><td>{r.students?.profiles?.full_name}</td><td>{r.fee_months?.month_label}</td><td>${money(r.fee_amount)}</td><td>${money(r.paid)}</td><td>${money(r.balance)}</td></tr>)}</tbody></table></div><p><b>Total outstanding: ${money(list.reduce((n,r)=>n+r.balance,0))}</b></p></div></div>;
}

function AdminStudentResults({setNotice}) {
  const subjects = ["English", "Somali", "Arabic", "Islamic", "History", "Geography", "Chemistry", "Biology", "Physics", "Mathematics", "ICT"];
  const stageNames = {first_monthly:"First Monthly",midterm_exam:"Midterm",second_monthly:"Second Monthly",final_exam:"Final Exam"};
  const [className,setClassName] = useState("F1");
  const [stage,setStage] = useState("first_monthly");
  const [year,setYear] = useState(null);
  const [students,setStudents] = useState([]);
  const [publications,setPublications] = useState([]);
  const [marks,setMarks] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const activeYear = await getActiveAcademicYear();
        const [{data: studentRows,error: studentError},{data: pubRows,error: pubError}] = await Promise.all([
          supabase.from("students").select("id,class_name,profiles:profile_id(full_name,login_id)").eq("class_name",className).order("created_at",{ascending:true}),
          supabase.from("exam_publications").select("class_name,exam_stage,published,created_at").eq("academic_year_id",activeYear.id).eq("class_name",className).eq("published",true)
        ]);
        if (studentError) throw studentError;
        if (pubError) throw pubError;
        if (!alive) return;
        setYear(activeYear); setStudents(studentRows||[]); setPublications(pubRows||[]);
        const stageOrder={first_monthly:1,midterm_exam:2,second_monthly:3,final_exam:4};
        const available=(pubRows||[]).filter(x=>stageOrder[x.exam_stage]).sort((a,b)=>stageOrder[a.exam_stage]-stageOrder[b.exam_stage]);
        const selected=available.some(x=>x.exam_stage===stage) ? stage : (available.at(-1)?.exam_stage || "first_monthly");
        setStage(selected);
        if (alive) setMarks([]);
      } catch(e) { if(alive){setError(e.message||"Natiijooyinka lama soo qaadi karin.");setStudents([]);setMarks([]);} }
      finally { if(alive) setLoading(false); }
    })();
    return () => {alive=false;};
  },[className]);

  useEffect(() => {
    let alive=true;
    (async()=>{
      if(!year || !students.length || !publications.some(p=>p.exam_stage===stage&&p.published)){setMarks([]);return;}
      setLoading(true);setError("");
      const {data,error:queryError}=await supabase.from("exam_results").select("*").eq("academic_year_id",year.id).eq("exam_stage",stage).in("student_id",students.map(s=>s.id));
      if(!alive)return;
      if(queryError){setError(queryError.message);setMarks([]);}else setMarks(data||[]);
      setLoading(false);
    })();
    return ()=>{alive=false;};
  },[stage,year,students]);

  const stageAvailable=publications.some(p=>p.exam_stage===stage&&p.published);
  const maxMark=stage.includes("monthly")?20:100;
  const byStudent=new Map();
  marks.forEach(r=>{if(!byStudent.has(r.student_id))byStudent.set(r.student_id,new Map());byStudent.get(r.student_id).set(r.subject_name,Number(r.score));});
  return <div className="panel">
    <div className="panel-title"><div><h2>Student Examination Results</h2><p className="muted">Dooro fasalka iyo imtixaanka si aad u aragto dhibcaha arday kasta.</p></div><GraduationCap/></div>
    <div className="form-grid">
      <Field label="Class"><select value={className} onChange={e=>setClassName(e.target.value)}>{["F1","F2","F3","F4"].map(c=><option key={c}>{c}</option>)}</select></Field>
      <Field label="Exam stage"><select value={stage} onChange={e=>setStage(e.target.value)}>{Object.entries(stageNames).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
    </div>
    <p className="muted">Academic Year: {academicYearLabel(year)} • Ardayda: {students.length}</p>
    {loading?<p className="empty">Loading results...</p>:error?<div className="hint">{error}</div>:!students.length?<div className="hint">Fasalkan arday lagama helin.</div>:!stageAvailable?<div className="hint"><h3>Imtixaankan weli lama soo deyn</h3><p>Marka Admin-ku daabaco {stageNames[stage]}, natiijooyinka ardayda fasalkan halkan ayay ka muuqan doonaan.</p></div>:<div className="table-wrap"><table><thead><tr><th>Student ID</th><th>Student Name</th>{subjects.map(sub=><th key={sub}>{sub}</th>)}<th>Average</th></tr></thead><tbody>{students.map(student=>{
      const subjectMarks=byStudent.get(student.id)||new Map();
      const values=subjects.map(sub=>subjectMarks.get(sub)).filter(v=>v!==undefined&&Number.isFinite(v));
      const avg=values.length===11?values.reduce((a,b)=>a+b,0)/11:null;
      return <tr key={student.id}><td>{student.profiles?.login_id||"—"}</td><td>{student.profiles?.full_name||"—"}</td>{subjects.map(sub=>{const value=subjectMarks.get(sub);return <td key={sub}>{value===undefined?"—":`${value}/${maxMark}`}</td>;})}<td><b>{avg===null?"—":`${avg.toFixed(2)}/${maxMark}`}</b><small style={{display:"block"}}>{values.length===11?"11/11 subjects":"Pending • "+values.length+"/11 subjects"}</small></td></tr>;
    })}</tbody></table></div>}
  </div>;
}

function AdminStudentRankings() {
  const subjects = [
    "English", "Somali", "Arabic", "Islamic", "History", "Geography",
    "Chemistry", "Biology", "Physics", "Mathematics", "ICT"
  ];
  const stageNames = {
    first_monthly: "First Monthly",
    midterm_exam: "Midterm",
    second_monthly: "Second Monthly",
    final_exam: "Final Exam"
  };
  const [stage, setStage] = useState("first_monthly");
  const [classFilter, setClassFilter] = useState("ALL");
  const [year, setYear] = useState(null);
  const [rankedRows, setRankedRows] = useState([]);
  const [publishedClasses, setPublishedClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      setRankedRows([]);
      try {
        const activeYear = await getActiveAcademicYear();
        const { data: publications, error: publicationError } = await supabase
          .from("exam_publications")
          .select("class_name,exam_stage,published")
          .eq("academic_year_id", activeYear.id)
          .eq("exam_stage", stage)
          .eq("published", true);
        if (publicationError) throw publicationError;

        const classes = [...new Set((publications || [])
          .map(item => item.class_name)
          .filter(name => ["F1", "F2", "F3", "F4"].includes(name)))];
        if (!alive) return;
        setYear(activeYear);
        setPublishedClasses(classes);

        if (!classes.length) {
          setRankedRows([]);
          return;
        }

        const { data: studentRows, error: studentError } = await supabase
          .from("students")
          .select("id,class_name,profiles:profile_id(full_name,login_id)")
          .in("class_name", classes)
          .order("class_name", { ascending: true });
        if (studentError) throw studentError;
        const students = studentRows || [];
        if (!students.length) {
          setRankedRows([]);
          return;
        }

        const { data: marks, error: marksError } = await supabase
          .from("exam_results")
          .select("student_id,subject_name,score,created_at")
          .eq("academic_year_id", activeYear.id)
          .eq("exam_stage", stage)
          .in("student_id", students.map(student => student.id))
          .order("created_at", { ascending: true });
        if (marksError) throw marksError;

        // If duplicate entries exist for a subject, the newest row wins.
        const marksByStudent = new Map();
        (marks || []).forEach(mark => {
          if (!marksByStudent.has(mark.student_id)) marksByStudent.set(mark.student_id, new Map());
          marksByStudent.get(mark.student_id).set(mark.subject_name, Number(mark.score));
        });

        const completeRows = students.map(student => {
          const subjectMap = marksByStudent.get(student.id) || new Map();
          const values = subjects.map(subject => subjectMap.get(subject));
          const complete = values.length === 11 && values.every(value => Number.isFinite(value));
          const average = complete ? values.reduce((sum, value) => sum + value, 0) / 11 : null;
          return {
            studentId: student.id,
            className: student.class_name,
            loginId: student.profiles?.login_id || "—",
            fullName: student.profiles?.full_name || "—",
            average
          };
        }).filter(student => student.average !== null);

        if (alive) setRankedRows(completeRows);
      } catch (err) {
        if (alive) {
          setError(err.message || "Student rankings lama soo qaadi karin.");
          setRankedRows([]);
          setPublishedClasses([]);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [stage]);

  const selectedRows = rankedRows
    .filter(student => classFilter === "ALL" || student.className === classFilter)
    .sort((a, b) => b.average - a.average || a.fullName.localeCompare(b.fullName));
  let previousAverage = null;
  let currentRank = 0;
  const visibleRows = selectedRows.map((student, index) => {
    if (previousAverage === null || Math.abs(student.average - previousAverage) > 0.000001) {
      currentRank = index + 1;
      previousAverage = student.average;
    }
    return { ...student, rank: currentRank };
  }).filter(student => student.rank <= 10);
  const maxMark = stage.includes("monthly") ? 20 : 100;

  return <div className="panel">
    <div className="panel-title">
      <div>
        <h2>Student Rankings — Top 10</h2>
        <p className="muted">Kala sarreynta ardayda iyadoo lagu salaynayo celceliska 11-ka maaddo.</p>
      </div>
      <GraduationCap/>
    </div>
    <div className="form-grid">
      <Field label="Exam stage">
        <select value={stage} onChange={event => setStage(event.target.value)}>
          {Object.entries(stageNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Field>
      <Field label="Ranking group">
        <select value={classFilter} onChange={event => setClassFilter(event.target.value)}>
          <option value="ALL">Overall — All Classes</option>
          { ["F1", "F2", "F3", "F4"].map(className => <option key={className} value={className}>{className} Top 10</option>)}
        </select>
      </Field>
    </div>
    <p className="muted">Academic Year: {academicYearLabel(year)} • Published classes: {publishedClasses.length ? publishedClasses.join(", ") : "None"}</p>
    {loading ? <p className="empty">Loading rankings...</p>
      : error ? <div className="hint">{error}</div>
      : !publishedClasses.length ? <div className="hint">Marxaladdan imtixaanka weli looma publish-gareyn fasallada F1–F4.</div>
      : classFilter !== "ALL" && !publishedClasses.includes(classFilter) ? <div className="hint">{classFilter} weli looma publish-gareyn marxaladdan.</div>
      : !visibleRows.length ? <div className="hint">Weli ma jiraan arday dhammeystiray 11-ka maaddo ee marxaladdan.</div>
      : <>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Rank</th><th>Student ID</th><th>Student Name</th><th>Class</th><th>Average</th></tr></thead>
            <tbody>
              {visibleRows.map(student => <tr key={student.studentId}>
                <td><b>{student.rank}</b></td>
                <td>{student.loginId}</td>
                <td>{student.fullName}</td>
                <td>{student.className}</td>
                <td><b>{student.average.toFixed(2)} / {maxMark}</b></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="hint">Waxaa la muujiyey {visibleRows.length} arday. Ardayda dhibco isku mid ah hesha waxay wadaagaan rank isku mid ah. Arday aan 11-ka maaddo dhammeystirin ranking-ka laguma daro.</p>
      </>}
  </div>;
}

function Results({rows,loading,publishedStage}) {
  const subjects = [
    "English", "Somali", "Arabic", "Islamic", "History", "Geography",
    "Chemistry", "Biology", "Physics", "Mathematics", "ICT"
  ];
  const stageNames = {
    first_monthly: "First Monthly",
    midterm_exam: "Midterm",
    second_monthly: "Second Monthly",
    final_exam: "Final Exam"
  };
  const maxMark = publishedStage?.exam_stage === "first_monthly" || publishedStage?.exam_stage === "second_monthly" ? 20 : 100;
  const latestBySubject = new Map();
  [...rows]
    .filter(r => r.subject_name && r.score !== null && r.score !== undefined)
    .sort((a,b) => new Date(b.created_at || b.published_at || 0) - new Date(a.created_at || a.published_at || 0))
    .forEach(r => { if (!latestBySubject.has(r.subject_name)) latestBySubject.set(r.subject_name,r); });
  const scores = subjects.map(subject => latestBySubject.get(subject)).filter(Boolean).map(r => Number(r.score));
  const average = scores.length ? scores.reduce((sum,n)=>sum+n,0)/scores.length : null;
  const complete = subjects.every(subject => latestBySubject.has(subject));

  return <div className="stack">
    <div className="panel">
      <h2>My Results</h2>
      {loading ? <p>Loading...</p> : !publishedStage ? (
        <div className="hint"><h3>Weli imtixaan lama soo deyn</h3><p>Natiijooyinkaaga waxay halkan ka soo muuqan doonaan marka maamulka dugsigu daabaco imtixaanka.</p></div>
      ) : <>
        <div className="panel-title"><div><h3>{stageNames[publishedStage.exam_stage]}</h3><p className="muted">Natiijada ugu dambaysa ee la daabacay • {publishedStage.class_name}</p></div><span className="pill">Published</span></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Subject</th><th>Marks</th><th>Result</th></tr></thead>
          <tbody>{subjects.map(subject => {
            const row = latestBySubject.get(subject);
            const score = row ? Number(row.score) : null;
            return <tr key={subject}><td>{subject}</td><td>{score === null ? "Pending" : `${score}/${maxMark}`}</td><td>{score === null ? "PENDING" : score >= maxMark/2 ? "PASS" : "FAIL"}</td></tr>;
          })}</tbody>
        </table></div>
        <div className="hint"><h3>Average</h3>
          {complete ? <p><strong>{average.toFixed(2)}/{maxMark}</strong></p> : <><p>{average === null ? "Pending" : `${average.toFixed(2)}/${maxMark}`}</p><small>Average-ka kama dambaysta ah wuxuu sugayaa dhammaan 11-ka maado.</small></>}
        </div>
      </>}
    </div>
  </div>;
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
