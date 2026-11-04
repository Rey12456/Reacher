import { createClient } from "@/lib/supabase/server";
import { PostHogProvider } from "@/components/posthog-provider";
import { Nav } from "./nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const key = process.env.POSTHOG_KEY;
  let userId: string | null = null;
  if (key) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from("profiles").select("consented_at").eq("user_id", user.id).maybeSingle();
      if (data?.consented_at) userId = user.id;
    }
  }

  return (
    <>
      {key && userId && (
        <PostHogProvider apiKey={key} host={process.env.POSTHOG_HOST ?? "https://us.i.posthog.com"} userId={userId} />
      )}
      <Nav />
      <main className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-10 lg:px-12">{children}</main>
    </>
  );
}
