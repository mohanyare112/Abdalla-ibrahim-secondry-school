import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function makePassword(length = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

async function nextLoginId(db: any, prefix: string) {
  const { data, error } = await db
    .from("profiles")
    .select("login_id")
    .like("login_id", `${prefix}%`);
  if (error) throw new Error(`Could not generate login ID: ${error.message}`);

  let highest = 0;
  for (const row of data ?? []) {
    const suffix = String(row.login_id).slice(prefix.length);
    if (/^\d+$/.test(suffix)) highest = Math.max(highest, Number(suffix));
  }
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      return json({ error: "Edge Function secrets are missing. Check Supabase function secrets." }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign-in required." }, 401);
    const token = authHeader.slice("Bearer ".length);

    const callerClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser(token);
    if (callerError || !callerData.user) return json({ error: "Your session is invalid. Sign in again." }, 401);

    const db = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerProfile, error: profileError } = await db
      .from("profiles")
      .select("id, role, active")
      .eq("id", callerData.user.id)
      .single();
    if (profileError || !callerProfile || callerProfile.role !== "admin" || callerProfile.active !== true) {
      return json({ error: "Only an active school administrator can create accounts." }, 403);
    }

    const body = await req.json();
    const action = String(body.action ?? "");
    const fullName = String(body.full_name ?? "").trim();
    if (!fullName) return json({ error: "Full name is required." }, 400);

    let role: string;
    let loginId: string;
    let password: string;
    let studentFields: Record<string, unknown> | null = null;

    if (action === "create_staff") {
      role = String(body.role ?? "");
      const prefixes: Record<string, string> = {
        teacher: "TCH",
        student_affairs: "SA",
        financial: "FIN",
      };
      if (!prefixes[role]) return json({ error: "Invalid staff role." }, 400);
      password = String(body.password ?? "");
      if (password.length < 8) return json({ error: "Password must contain at least 8 characters." }, 400);
      loginId = await nextLoginId(db, prefixes[role]);
    } else if (action === "create_student") {
      role = "student";
      const className = String(body.class_name ?? "");
      const admissionYear = Number(body.admission_year);
      if (!["F1", "F2", "F3", "F4"].includes(className)) return json({ error: "Choose a valid class (F1-F4)." }, 400);
      if (!Number.isInteger(admissionYear) || admissionYear < 2000 || admissionYear > 2099) {
        return json({ error: "Admission year is invalid." }, 400);
      }
      const prefix = `AISS${String(admissionYear).slice(-2)}`;
      loginId = await nextLoginId(db, prefix);
      password = String(body.password ?? "") || makePassword();
      if (password.length < 8) return json({ error: "Password must contain at least 8 characters." }, 400);
      studentFields = {
        class_name: className,
        admission_year: admissionYear,
        gender: body.gender ? String(body.gender) : null,
        status: "active",
      };
    } else {
      return json({ error: "Unknown account creation action." }, 400);
    }

    const email = `${loginId.toLowerCase()}@abdalla.school`;
    const { data: authData, error: authError } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, login_id: loginId, role },
    });
    if (authError || !authData.user) {
      return json({ error: authError?.message ?? "Could not create authentication user." }, 400);
    }

    const userId = authData.user.id;
    const { error: insertProfileError } = await db.from("profiles").insert({
      id: userId,
      login_id: loginId,
      full_name: fullName,
      role,
      active: true,
    });
    if (insertProfileError) {
      await db.auth.admin.deleteUser(userId);
      return json({ error: `Profile creation failed: ${insertProfileError.message}` }, 400);
    }

    if (studentFields) {
      const { error: studentError } = await db.from("students").insert({
        profile_id: userId,
        ...studentFields,
      });
      if (studentError) {
        await db.from("profiles").delete().eq("id", userId);
        await db.auth.admin.deleteUser(userId);
        return json({ error: `Student record creation failed: ${studentError.message}` }, 400);
      }
    }

    return json({ success: true, login_id: loginId, password, role });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
  }
});
