import { SignIn } from "@clerk/clerk-react";

export default function LoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-white dark:bg-slate-950">
      <SignIn routing="path" path="/login" signUpUrl="/register" />
    </div>
  );
}
