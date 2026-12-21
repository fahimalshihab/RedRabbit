import { Suspense, lazy, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import Layout from "./components/Layout";
import { apiRequest, clearAuth, ensureLocalAuth, storeAuth } from "./api/client";
import type { TokenResponse } from "./api/types";
import Dashboard from "./pages/Dashboard";
import Challenges from "./pages/Challenges";
const WebCatalog = lazy(() => import("./pages/WebCatalog"));
const LearningPaths = lazy(() => import("./pages/LearningPaths"));
const VisualLearning = lazy(() => import("./pages/VisualLearning"));
const OsiModelLesson = lazy(() => import("./pages/OsiModelLesson"));
const Labs = lazy(() => import("./pages/Labs"));
const LabWriteupPage = lazy(() => import("./pages/LabWriteupPage"));
const CTF = lazy(() => import("./pages/CTF"));
const CTFCategoryPage = lazy(() => import("./pages/CTFCategoryPage"));
const CTFCryptographyModule = lazy(() => import("./pages/CTFCryptographyModule"));
const CTFCryptohack = lazy(() => import("./pages/CTFCryptohack"));
const CTFCryptohackCategory = lazy(() => import("./pages/CTFCryptohackCategory"));
const CTFCryptoChallenge = lazy(() => import("./pages/CTFCryptoChallenge"));
const CTFCtfArchive = lazy(() => import("./pages/CTFCtfArchive"));
const CTFCtfArchiveChallenge = lazy(() => import("./pages/CTFCtfArchiveChallenge"));
const CTFCryptoWriteups = lazy(() => import("./pages/CTFCryptoWriteups"));
const CTFCryptoWriteupEntry = lazy(() => import("./pages/CTFCryptoWriteupEntry"));
const CTFCryptoTools = lazy(() => import("./pages/CTFCryptoTools"));
const CTFReverseEngineeringModule = lazy(() => import("./pages/CTFReverseEngineeringModule"));
const CTFReverseEngineeringWriteups = lazy(() => import("./pages/CTFReverseEngineeringWriteups"));
const CTFReverseEngineeringEntry = lazy(() => import("./pages/CTFReverseEngineeringEntry"));
const CTFReverseEngineeringTools = lazy(() => import("./pages/CTFReverseEngineeringTools"));
const CTFForensicsModule = lazy(() => import("./pages/CTFForensicsModule"));
const CTFForensicsWriteups = lazy(() => import("./pages/CTFForensicsWriteups"));
const CTFForensicsEntry = lazy(() => import("./pages/CTFForensicsEntry"));
const CTFForensicsTools = lazy(() => import("./pages/CTFForensicsTools"));
const CommandPlayground = lazy(() => import("./pages/CommandPlayground"));
const ToolAcademy = lazy(() => import("./pages/ToolAcademy"));
const Reports = lazy(() => import("./pages/Reports"));
const AiMentor = lazy(() => import("./pages/AiMentor"));
const Documentation = lazy(() => import("./pages/Documentation"));
import ServiceDetailPage from "./pages/ServiceDetailPage";
import ChallengeDetailPage from "./pages/ChallengeDetailPage";
import LabWorkspace from "./pages/LabWorkspace";
import VMManager from "./pages/VMManager";
import ImageLibrary from "./pages/ImageLibrary";
import Architecture from "./pages/Architecture";
import ProgressPage from "./pages/ProgressPage";
import Settings from "./pages/Settings";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5000,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "ready" | "login">("checking");
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await ensureLocalAuth();
      if (cancelled) return;
      setState(ok ? "ready" : "login");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body =
        mode === "register"
          ? { username, password, display_name: displayName || username }
          : { username, password };
      const response = await apiRequest<TokenResponse>(`/auth/${mode}`, {
        method: "POST",
        body,
        auth: false,
        retryAuth: false,
      });
      storeAuth(response);
      client.clear();
      setState("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const switchToLocal = async () => {
    setError("");
    const ok = await ensureLocalAuth();
    if (ok) {
      client.clear();
      setState("ready");
    } else {
      setError("Local auto-login is disabled on this host.");
    }
  };

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-muted">
        Connecting to RedRabbit…
      </div>
    );
  }
  if (state === "ready") return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <form onSubmit={submit} className="panel w-full max-w-md space-y-4 p-6">
        <div>
          <div className="cond text-2xl font-bold text-ink">REDRABBIT</div>
          <p className="mt-1 text-xs text-muted">
            Sign in to the local platform. Loopback auto-login is attempted first; if it is
            disabled, register or log in with a local account.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={`btn btn-sm ${mode === "login" ? "btn-primary" : ""}`}
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === "register" ? "btn-primary" : ""}`}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>
        {error ? (
          <div role="alert" className="rounded-md border border-red/50 bg-reddim px-3 py-2 text-xs text-red">
            {error}
          </div>
        ) : null}
        <label className="block text-xs text-muted">
          Username
          <input
            className="input mt-1"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
            minLength={3}
          />
        </label>
        {mode === "register" ? (
          <label className="block text-xs text-muted">
            Display name (optional)
            <input
              className="input mt-1"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </label>
        ) : null}
        <label className="block text-xs text-muted">
          Password
          <input
            className="input mt-1"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
            minLength={mode === "register" ? 8 : 1}
          />
        </label>
        <div className="flex items-center justify-between gap-2">
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Working…" : mode === "register" ? "Create account" : "Log in"}
          </button>
          <button type="button" className="btn btn-sm" onClick={switchToLocal} disabled={busy}>
            Retry loopback auto-login
          </button>
        </div>
        <button
          type="button"
          className="text-xs text-muted underline hover:text-red"
          onClick={() => {
            clearAuth();
            setState("login");
          }}
        >
          Clear stored token
        </button>
      </form>
    </div>
  );
}

const webCatalog = (view: "home" | "bscp" | "topic" | "lab" | "learn") => (
  <Suspense fallback={<div className="p-6 text-sm text-muted">Loading Web catalog…</div>}>
    <WebCatalog view={view} />
  </Suspense>
);

const lazyPage = (node: React.ReactNode) => (
  <Suspense fallback={<div className="p-6 text-sm text-muted">Loading…</div>}>{node}</Suspense>
);

function RedirectCryptoCategory() {
  const { categoryId } = useParams<{ categoryId: string }>();
  return (
    <Navigate
      to={`/ctf/categories/cryptography/cryptohack/category/${encodeURIComponent(categoryId ?? "")}`}
      replace
    />
  );
}

function RedirectCryptoChallenge() {
  const { challengeId } = useParams<{ challengeId: string }>();
  return (
    <Navigate
      to={`/ctf/categories/cryptography/cryptohack/challenge/${encodeURIComponent(challengeId ?? "")}`}
      replace
    />
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthGate>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/learning-paths" element={lazyPage(<LearningPaths />)} />
              <Route path="/visual-learning" element={lazyPage(<VisualLearning />)} />
              <Route path="/visual-learning/osi-model" element={lazyPage(<OsiModelLesson />)} />
              <Route path="/labs" element={lazyPage(<Labs />)} />
              <Route path="/ctf" element={lazyPage(<CTF />)} />
              <Route path="/ctf/categories/cryptography" element={lazyPage(<CTFCryptographyModule />)} />
              <Route path="/ctf/categories/cryptography/cryptohack" element={lazyPage(<CTFCryptohack />)} />
              <Route path="/ctf/categories/cryptography/cryptohack/category/:categoryId" element={lazyPage(<CTFCryptohackCategory />)} />
              <Route path="/ctf/categories/cryptography/cryptohack/challenge/:challengeId" element={lazyPage(<CTFCryptoChallenge />)} />
              <Route path="/ctf/categories/cryptography/ctf-archive" element={lazyPage(<CTFCtfArchive />)} />
              <Route path="/ctf/categories/cryptography/ctf-archive/challenge/:challengeId" element={lazyPage(<CTFCtfArchiveChallenge />)} />
              <Route path="/ctf/categories/cryptography/writeups" element={lazyPage(<CTFCryptoWriteups />)} />
              <Route path="/ctf/categories/cryptography/writeups/entry/:entryId" element={lazyPage(<CTFCryptoWriteupEntry />)} />
              <Route path="/ctf/categories/cryptography/tools" element={lazyPage(<CTFCryptoTools />)} />
              <Route path="/ctf/categories/reverse-engineering" element={lazyPage(<CTFReverseEngineeringModule />)} />
              <Route path="/ctf/categories/reverse-engineering/writeups" element={lazyPage(<CTFReverseEngineeringWriteups />)} />
              <Route path="/ctf/categories/reverse-engineering/writeups/entry/:entryId" element={lazyPage(<CTFReverseEngineeringEntry />)} />
              <Route path="/ctf/categories/reverse-engineering/tools" element={lazyPage(<CTFReverseEngineeringTools />)} />
              <Route path="/ctf/categories/forensics" element={lazyPage(<CTFForensicsModule />)} />
              <Route path="/ctf/categories/forensics/writeups" element={lazyPage(<CTFForensicsWriteups />)} />
              <Route path="/ctf/categories/forensics/writeups/entry/:entryId" element={lazyPage(<CTFForensicsEntry />)} />
              <Route path="/ctf/categories/forensics/tools" element={lazyPage(<CTFForensicsTools />)} />
              <Route path="/ctf/categories/:categoryId" element={lazyPage(<CTFCategoryPage />)} />
              <Route path="/ctf/categories/cryptography/category/:categoryId" element={<RedirectCryptoCategory />} />
              <Route path="/ctf/categories/cryptography/challenge/:challengeId" element={<RedirectCryptoChallenge />} />
              <Route path="/ctf/cryptohack" element={<Navigate to="/ctf/categories/cryptography/cryptohack" replace />} />
              <Route path="/ctf/cryptohack/category/:categoryId" element={<RedirectCryptoCategory />} />
              <Route path="/ctf/cryptohack/:challengeId" element={<RedirectCryptoChallenge />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/command-playground" element={lazyPage(<CommandPlayground />)} />
              <Route path="/tool-academy" element={lazyPage(<ToolAcademy />)} />
              <Route path="/attack-paths" element={webCatalog("bscp")} />
              <Route path="/reports" element={lazyPage(<Reports />)} />
              <Route path="/ai-mentor" element={lazyPage(<AiMentor />)} />
              <Route path="/documentation" element={lazyPage(<Documentation />)} />
              <Route path="/challenges/categories/web" element={webCatalog("home")} />
              <Route path="/challenges/categories/web/bscp" element={webCatalog("bscp")} />
              <Route path="/challenges/categories/web/learn/:topicId" element={webCatalog("learn")} />
              <Route path="/challenges/categories/web/topics/:topicId" element={webCatalog("topic")} />
              <Route path="/challenges/categories/web/topics/:topicId/labs/:labId" element={webCatalog("lab")} />
              <Route path="/challenges/categories/active-directory/labs/:labId" element={lazyPage(<LabWriteupPage />)} />
              <Route path="/challenges/categories/:categoryId" element={<Challenges />} />
              <Route path="/services" element={<Navigate to="/challenges" replace />} />
              <Route path="/services/:serviceId" element={<ServiceDetailPage />} />
              <Route path="/challenges/:challengeId" element={<ChallengeDetailPage />} />
              <Route path="/lab/:sessionId" element={<LabWorkspace />} />
              <Route path="/vms" element={<VMManager />} />
              <Route path="/images" element={<ImageLibrary />} />
              <Route path="/architecture" element={<Architecture />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AuthGate>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
