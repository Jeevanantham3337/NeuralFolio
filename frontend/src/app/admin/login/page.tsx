import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-grid px-5">
      <div className="glass w-full max-w-sm rounded-2xl p-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">Admin</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Private area. Authorised access only.</p>
        <LoginForm />
      </div>
    </main>
  );
}
