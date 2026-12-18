import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Missing authorization" }, 401);

  const callerClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error: userError } = await callerClient.auth.getUser();
  if (userError || !user) return json({ error: "Invalid session" }, 401);

  const admin = createClient(url, serviceKey);
  const { data: caller } = await admin.from("profiles").select("role,active").eq("id", user.id).single();
  if (!caller?.active) return json({ error: "Account inactive" }, 403);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const action = body.action;
  const isStudent = action === "create_student";
  const allowed = isStudent
    ? ["student_affairs", "admin"].includes(caller.role)
    : caller.role === "admin";
  if (!allowed) return json({ error: "You do not have permission for this action" }, 403);

  const fullName = String(body.full_name || "").trim();
  if (fullName.length < 2) return json({ error: "Full name is required" }, 400);

  let loginId = "";
  let role = "student";
  let className: string | null = null;
  let admissionYear: number | null = null;
  if (isStudent) {
    admissionYear = Number(body.admission_year);
    className = String(body.class_name || "");
    if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > 2099) return json({ error: "Invalid admission year" }, 400);
    if (!["F1", "F2", "F3", "F4"].includes(className)) return json({ error: "Invalid class" }, 400);
    const { data, error } = await admin.rpc("next_student_login_id", { p_year: admissionYear });
    if (error) return json({ error: error.message }, 400);
    loginId = data;
  } else {
    role = String(body.role || "");
    if (!["teacher", "student_affairs", "financial"].includes(role)) return json({ error: "Invalid staff role" }, 400);
    const { count } = await admin.from("profiles").select("*", { count: "exact", head: true }).neq("role", "student");
    loginId = `AISS-${role.toUpperCase().replaceAll("_","-")}-${String((count || 0) + 1).padStart(3,"0")}`;
  }

  const password = String(body.password || (isStudent ? crypto.randomUUID().slice(0, 12) : ""));
  if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
  const email = `${loginId.toLowerCase()}@aiss.school`;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { full_name: fullName, login_id: loginId, role }
  });
  if (createError || !created.user) return json({ error: createError?.message || "Could not create account" }, 400);

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id, login_id: loginId, full_name: fullName, role, active: true
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ error: profileError.message }, 400);
  }

  if (isStudent) {
    const { error: studentError } = await admin.from("students").insert({
      profile_id: created.user.id, class_name: className, admission_year: admissionYear,
      gender: body.gender || null
    });
    if (studentError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return json({ error: studentError.message }, 400);
    }
  }
  await admin.from("audit_logs").insert({ actor_id: user.id, action: `created_${role}`, table_name: "profiles", record_id: created.user.id });
  return json({ success: true, login_id: loginId, password, role, full_name: fullName });
});
