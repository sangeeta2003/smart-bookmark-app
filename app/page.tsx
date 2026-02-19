"use client";

import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getBrowserSupabaseClient, type Bookmark } from "@/lib/supabaseClient";

type ViewState = "loading" | "signedOut" | "signedIn";

export default function Home() {
  const supabase = useMemo(() => getBrowserSupabaseClient(), []);

  const [view, setView] = useState<ViewState>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state and subscribe to changes
  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;

      const currentSession = data.session ?? null;
      setSession(currentSession);
      setView(currentSession ? "signedIn" : "signedOut");
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setView(newSession ? "signedIn" : "signedOut");
      if (!newSession) {
        setBookmarks([]);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  // Fetch bookmarks + subscribe to realtime updates for current user
  useEffect(() => {
    if (!session?.user) return;

    const userId = session.user.id;
    let isCancelled = false;

    const fetchInitial = async () => {
      const { data, error } = await supabase
        .from("bookmarks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        if (!isCancelled) setError("Failed to load bookmarks.");
        return;
      }

      if (!isCancelled) {
        setBookmarks(data ?? []);
        setError(null);
      }
    };

    fetchInitial();

    const channel = supabase
      .channel(`bookmarks:user:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setBookmarks((current) => {
            if (payload.eventType === "INSERT") {
              const newRow = payload.new as Bookmark;
              const exists = current.some((b) => b.id === newRow.id);
              if (exists) return current;
              return [newRow, ...current];
            }

            if (payload.eventType === "DELETE") {
              const oldRow = payload.old as Bookmark;
              return current.filter((b) => b.id !== oldRow.id);
            }

            if (payload.eventType === "UPDATE") {
              const updated = payload.new as Bookmark;
              return current.map((b) => (b.id === updated.id ? updated : b));
            }

            return current;
          });
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          // noop – ready for realtime events
        }
      });

    return () => {
      isCancelled = true;
      supabase.removeChannel(channel);
    };
  }, [session, supabase]);

  const handleGoogleSignIn = async () => {
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
      });

      if (error) {
        console.error(error);
        setError(error.message || "Google sign-in failed. Please try again.");
      }
    } catch (e) {
      console.error(e);
      setError("Unexpected error during Google sign-in.");
    }
  };

  const handleSignOut = async () => {
    setError(null);
    await supabase.auth.signOut();
  };

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim();

    if (!trimmedUrl || !trimmedTitle) {
      setError("Both URL and title are required.");
      return;
    }

    try {
      setIsSubmitting(true);

      const { error } = await supabase.from("bookmarks").insert({
        url: trimmedUrl,
        title: trimmedTitle,
        // user_id will default to auth.uid() in DB
      });

      if (error) {
        console.error(error);
        setError("Failed to add bookmark.");
        return;
      }

      setUrl("");
      setTitle("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    setError(null);

    const { error } = await supabase.from("bookmarks").delete().eq("id", id);
    if (error) {
      console.error(error);
      setError("Failed to delete bookmark.");
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Smart Bookmark App
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Personal, realtime bookmark manager powered by Supabase.
          </p>
        </div>

        {view === "signedIn" && session?.user && (
          <div className="flex items-center gap-3">
            <div className="hidden text-right text-xs text-zinc-400 sm:block">
              <div className="truncate font-medium text-zinc-200">
                {session.user.user_metadata.full_name ??
                  session.user.email ??
                  "Signed in"}
              </div>
              <div className="truncate">
                {session.user.email ?? session.user.id}
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center rounded-full border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-800/80"
            >
              Sign out
            </button>
          </div>
        )}
      </header>

      {error && (
        <div className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      )}

      {view === "loading" && (
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-zinc-300">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-500 border-t-zinc-200" />
            <p className="text-sm">Checking your session…</p>
          </div>
        </div>
      )}

      {view === "signedOut" && (
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/80 px-6 py-8 shadow-xl shadow-black/40">
            <h2 className="text-xl font-semibold tracking-tight">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Sign in with Google to start saving private bookmarks that sync in
              real-time across your tabs.
            </p>

            <button
              onClick={handleGoogleSignIn}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-100 active:bg-zinc-200"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-sm bg-gradient-to-br from-blue-500 via-green-500 to-red-500 text-[10px] font-bold text-white">
                G
              </span>
              <span>Continue with Google</span>
            </button>

            <p className="mt-4 text-xs text-zinc-500">
              We only use Google for sign-in. No passwords to remember.
            </p>
          </div>
        </div>
      )}

      {view === "signedIn" && session?.user && (
        <section className="flex flex-1 flex-col gap-8">
          <form
            onSubmit={handleAddBookmark}
            className="rounded-2xl border border-zinc-800/80 bg-zinc-900/80 p-4 shadow-lg shadow-black/40 sm:p-5"
          >
            <h2 className="text-sm font-medium text-zinc-200">
              Add a new bookmark
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_2fr_auto]">
              <input
                type="url"
                required
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-10 w-full rounded-full border border-zinc-700/80 bg-zinc-900 px-4 text-sm text-zinc-100 outline-none ring-0 placeholder:text-zinc-500 focus:border-zinc-400"
              />
              <input
                type="text"
                required
                placeholder="Short title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 w-full rounded-full border border-zinc-700/80 bg-zinc-900 px-4 text-sm text-zinc-100 outline-none ring-0 placeholder:text-zinc-500 focus:border-zinc-400"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 rounded-full bg-zinc-50 px-4 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Saving…" : "Save"}
              </button>
            </div>
          </form>

          <div className="flex-1 rounded-2xl border border-zinc-800/80 bg-zinc-950/40 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-zinc-200">
                Your bookmarks
              </h2>
              <span className="text-xs text-zinc-500">
                {bookmarks.length} saved
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">
                You don&apos;t have any bookmarks yet. Add one above and watch
                it appear instantly here (and in any other open tab).
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {bookmarks.map((bookmark) => (
                  <li
                    key={bookmark.id}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-zinc-800/70 bg-zinc-900/60 px-3 py-2.5 text-sm hover:border-zinc-500/80"
                  >
                    <div className="min-w-0">
                      <a
                        href={bookmark.url}
                        target="_blank"
                        rel="noreferrer"
                        className="line-clamp-1 font-medium text-zinc-50 hover:underline"
                      >
                        {bookmark.title}
                      </a>
                      <p className="mt-0.5 line-clamp-1 text-xs text-zinc-400">
                        {bookmark.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBookmark(bookmark.id)}
                      className="mt-0.5 inline-flex h-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 px-2 text-[11px] font-medium text-zinc-300 opacity-0 transition group-hover:opacity-100 hover:bg-zinc-800"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
