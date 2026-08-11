import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogIn, AlertCircle, ShieldAlert } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [consented, setConsented] = useState(false);
  const loginMut = useLogin();
  const { setToken } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consented) return;
    try {
      const result = await loginMut.mutateAsync({
        data: { username, password },
      });
      if (result.token && result.user) {
        setToken(
          result.token as string,
          result.user as { id: string; username: string },
        );
      }
      setLocation("/chat");
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-slate-50">
      {/* Abstract Background Image */}
      <img
        src={`${import.meta.env.BASE_URL}images/auth-bg.png`}
        alt="Abstract gradient background"
        className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-multiply"
      />

      <div className="relative z-10 w-full max-w-4xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Consent Panel */}
          <div className="glass-panel p-8 md:p-10 rounded-[2rem] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <ShieldAlert className="w-5 h-5 text-amber-600" />
                </div>
                <h2 className="text-xl font-display font-bold text-slate-900">Consent of Use</h2>
              </div>

              <p className="text-slate-600 text-sm leading-relaxed mb-4">
                By using this application, you acknowledge and agree to the following:
              </p>

              <ul className="text-slate-600 text-sm leading-relaxed space-y-2 list-disc list-inside mb-6">
                <li>
                  All interactions and data entered into this application are{" "}
                  <span className="font-semibold text-slate-800">captured, stored, and may be reviewed</span>{" "}
                  for quality assurance, research, and improvement purposes.
                </li>
                <li>
                  You <span className="font-semibold text-slate-800">must not</span> enter any personally
                  identifiable information (PII) into this application. This includes, but is not limited to,
                  your full name, identity number, address, phone number, or financial details.
                </li>
                <li>
                  Your use of this application constitutes acceptance of these terms.
                </li>
              </ul>
            </div>

            <label className="flex items-start gap-3 cursor-pointer group mt-2">
              <input
                type="checkbox"
                checked={consented}
                onChange={(e) => setConsented(e.target.checked)}
                className="mt-0.5 w-5 h-5 rounded border-slate-300 accent-primary cursor-pointer flex-shrink-0"
              />
              <span className="text-sm text-slate-700 group-hover:text-slate-900 transition-colors">
                I have read and understood the above. I agree not to enter any personally identifiable
                information and I consent to my data being captured.
              </span>
            </label>
          </div>

          {/* Login Panel */}
          <div className="glass-panel p-8 md:p-10 rounded-[2rem]">
            <div className="flex flex-col items-center text-center mb-8">
              <img
                className="w-80 mb-10"
                src={`images/icdf.png`}
                alt="ICDF logo"
              />
              <h1 className="text-2xl font-display font-bold text-slate-900">
                Welcome to the AI-frikaans Assistant
              </h1>
              <p className="text-slate-500 mt-2">Sign in to start learning Afrikaans</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {loginMut.isError && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm flex items-start gap-2 border border-red-100">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p>Invalid credentials. Please check your username and password.</p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 ml-1">Username</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                  className="bg-white/80 h-14"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 ml-1">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="bg-white/80 h-14"
                />
              </div>

              {!consented && (
                <p className="text-xs text-amber-600 text-center">
                  Please accept the Consent of Use to enable sign in.
                </p>
              )}

              <Button
                type="submit"
                className="w-full h-14 mt-4 text-base"
                disabled={loginMut.isPending || !username || !password || !consented}
              >
                {loginMut.isPending ? (
                  "Signing in..."
                ) : (
                  <>
                    Sign In <LogIn className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
