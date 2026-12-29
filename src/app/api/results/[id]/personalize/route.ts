import { createClient } from "@/lib/supabase/server";
import { PROFILE_TEXT_LIMIT, writePersonalMessage } from "@/lib/drafts";
import { track } from "@/lib/track";
import type { Fact, Profile } from "@/lib/types";

export const maxDuration = 30;

// Rewrites the follow-up message from profile text the user pasted. The pasted text is not stored.
export async function POST(request: Request, ctx: RouteContext<"/api/results/[id]/personalize">) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const profileText = typeof body.profile_text === "string" ? body.profile_text.trim().slice(0, PROFILE_TEXT_LIMIT) : "";
  if (profileText.length < 40) return Response.json({ error: "Paste more of their profile, such as the Experience section." }, { status: 400 });

  const { data: row } = await supabase
    .from("search_results")
    .select("id, verified, contact:contacts(name, title), search:searches(company, role)")
    .eq("id", id)
    .maybeSingle();
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });

  const { data: profile } = await supabase.from("profiles").select("name, summary").eq("user_id", user.id).single<Pick<Profile, "name" | "summary">>();
  const contact = row.contact as unknown as { name: string; title: string | null };
  const search = row.search as unknown as { company: string; role: string };

  try {
    const draft = await writePersonalMessage({
      profile: profile ?? { name: null, summary: null },
      person: { name: contact.name, title: contact.title ?? "" },
      company: search.company,
      role: search.role,
      verified: row.verified as Fact[],
      profileText,
    });
    const { data: updated } = await supabase
      .from("search_results")
      .update({ message_ai: draft.message, message_text: draft.message, model: draft.model })
      .eq("id", id)
      .select("id, message_text")
      .single();
    await track(user.id, "message_personalized", { chars: profileText.length > 2000 ? "2000+" : profileText.length > 500 ? "500-2000" : "under_500" });
    return Response.json(updated);
  } catch {
    return Response.json({ error: "Couldn't rewrite the message. Try again." }, { status: 502 });
  }
}
