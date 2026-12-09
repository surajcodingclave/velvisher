import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#101A30] text-sm text-[#c9d3ea]">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
