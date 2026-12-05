import { SignUp } from "@clerk/clerk-react";

export default function RegisterPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-white dark:bg-slate-950">
      <SignUp routing="path" path="/register" signInUrl="/login" />
    </div>
  );
}
