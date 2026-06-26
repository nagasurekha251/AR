import React, { useState } from "react";
import { Auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup, signInAnonymously } from "firebase/auth";
import { Firestore, doc, setDoc, getDoc } from "firebase/firestore";
import { Sparkles, Mail, Lock, User, Eye, EyeOff, ShieldCheck } from "lucide-react";

interface LoginPanelProps {
  auth: Auth;
  db: Firestore;
  onSuccess: () => void;
  onGuestSuccess?: (guestUser?: any) => void;
  themeMode: "light" | "dark";
  initialIsRegister?: boolean;
}

export default function LoginPanel({ auth, db, onSuccess, onGuestSuccess, themeMode, initialIsRegister = false }: LoginPanelProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isRegister, setIsRegister] = useState(initialIsRegister);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncUserToFirestore = async (user: any, name: string) => {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    const updateData: any = {};
    // If a new name is provided, update it. If not, try to use displayName or fallback.
    const newName = name || user.displayName || user.email?.split('@')[0] || "Student";
    
    if (newName && (!userSnap.exists() || (userSnap.data() as any).name !== newName)) {
      updateData.name = newName;
    } else if (!userSnap.exists()) {
      updateData.name = "Student";
    }

    if (!userSnap.exists()) {
      updateData.userId = user.uid;
      updateData.language = "en";
      updateData.scanCount = 0;
    }

    await setDoc(userRef, updateData, { merge: true });
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      await syncUserToFirestore(result.user, result.user.displayName || result.user.email?.split('@')[0] || "");
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      let gid = localStorage.getItem("ar_study_guest_id");
      if (!gid) {
        gid = `student_${Math.random().toString(36).substring(2, 11)}`;
        localStorage.setItem("ar_study_guest_id", gid);
      }
      
      const guestEmail = `${gid}@arstudy.com`;
      const guestPassword = "arstudy_guest_pass_123";
      
      let user;
      try {
        const result = await signInWithEmailAndPassword(auth, guestEmail, guestPassword);
        user = result.user;
      } catch (authErr: any) {
        if (authErr.code === "auth/user-not-found" || authErr.code === "auth/invalid-credential") {
          try {
             const result = await createUserWithEmailAndPassword(auth, guestEmail, guestPassword);
             user = result.user;
          } catch (e: any) {
             console.warn("Could not register guest on firebase", e);
             user = { uid: gid, email: guestEmail };
          }
        } else {
          console.warn("Could not authenticate guest on firebase", authErr);
          user = { uid: gid, email: guestEmail };
        }
      }

      try {
        await syncUserToFirestore(user, "Guest Student");
      } catch (e) {
        console.warn("Could not sync guest user to firestore", e);
      }
      
      if (onGuestSuccess) {
        onGuestSuccess(user);
      } else {
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isRegister) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: fullName });
        await syncUserToFirestore(userCredential.user, fullName);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isLight = themeMode === "light";
  const inputClass = `w-full p-4 pl-12 rounded-2xl border ${
    isLight 
      ? 'bg-white border-slate-200 text-slate-900 placeholder-slate-400' 
      : 'bg-neutral-800 border-neutral-700 text-white placeholder-neutral-500'
  } focus:ring-2 focus:ring-orange-500 outline-none`;
  const labelClass = `block text-[10px] font-bold ${isLight ? 'text-slate-500' : 'text-neutral-400'} mb-1 ml-1 uppercase tracking-wider`;

  return (
    <div className={`p-8 rounded-[2rem] border ${
      isLight ? 'bg-white border-slate-200 shadow-xl shadow-orange-500/5' : 'bg-neutral-900 border-white/10 shadow-2xl'
    } w-full max-w-sm mx-auto`}>
      <div className="flex justify-center mb-6">
        <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border ${
          isLight ? 'border-orange-500/30 bg-orange-50 text-orange-600' : 'border-orange-500/30 bg-orange-500/10 text-orange-300'
        } text-xs font-semibold`}>
          <ShieldCheck className="w-4 h-4" />
          {isRegister ? "Join the Student Network" : "Academic Performance Secured"}
        </div>
      </div>
      <h2 className={`text-3xl font-bold mb-2 text-center ${isLight ? 'text-slate-900' : 'text-white'}`}>
        {isRegister ? "Create Account" : "Welcome Back"}
      </h2>
      <p className={`text-center mb-8 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
        {isRegister ? "Set up your profile to start tracking metrics" : "Sign in to resume your training logs"}
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        {isRegister && (
          <div>
            <label className={labelClass}>FULL NAME</label>
            <div className="relative">
              <User className={`absolute left-4 top-4.5 w-5 h-5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Student Fullname" className={inputClass} required={isRegister} />
            </div>
          </div>
        )}
        
        <div>
          <label className={labelClass}>EMAIL ADDRESS</label>
          <div className="relative">
            <Mail className={`absolute left-4 top-4.5 w-5 h-5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" className={inputClass} required />
          </div>
        </div>

        <div>
           <label className={labelClass}>PASSWORD</label>
          <div className="relative">
            <Lock className={`absolute left-4 top-4.5 w-5 h-5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "At least 6 characters" : "........"}
              className={inputClass}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className={`absolute right-4 top-4.5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>
        
        {isRegister && (
          <div>
            <label className={labelClass}>CONFIRM PASSWORD</label>
            <div className="relative">
              <Lock className={`absolute left-4 top-4.5 w-5 h-5 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`} />
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Retype password"
                className={inputClass}
                required={isRegister}
              />
            </div>
          </div>
        )}

        {!isRegister && (
          <div className="flex items-center justify-between text-sm">
            <label className={`flex items-center gap-2 cursor-pointer ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
              <input type="checkbox" className="accent-orange-500 w-4 h-4" /> Remember Me
            </label>
            <button type="button" className="text-orange-500 font-semibold text-xs hover:text-orange-600">Forgot Password?</button>
          </div>
        )}
        
        {error && <p className="text-red-500 text-sm">{error}</p>}
        
        <button
          type="submit"
          disabled={loading}
          className="w-full p-4 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-lg transition shadow-lg shadow-orange-500/20"
        >
          {loading ? "Processing..." : isRegister ? "Register & Start Training" : "Login to Dashboard"}
        </button>
      </form>
      
      <div className={`text-center my-6 text-xs uppercase tracking-widest font-semibold flex items-center gap-3 ${isLight ? 'text-slate-400' : 'text-neutral-500'}`}>
        <div className={`h-px flex-1 ${isLight ? 'bg-slate-200' : 'bg-neutral-700'}`}></div>
        OR CONTINUE WITH
        <div className={`h-px flex-1 ${isLight ? 'bg-slate-200' : 'bg-neutral-700'}`}></div>
      </div>

      <button onClick={handleGoogleSignIn} className={`w-full p-4 mb-3 rounded-2xl border flex items-center justify-center gap-3 transition ${
        isLight ? 'border-slate-200 text-slate-700 hover:bg-slate-50' : 'border-neutral-700 text-white hover:bg-neutral-800'
      }`}>
        <Sparkles className="w-5 h-5 text-orange-500" /> Continue with Google
      </button>

      <button onClick={handleGuestSignIn} className={`w-full p-4 mb-6 rounded-2xl border flex items-center justify-center gap-3 transition ${
        isLight ? 'border-slate-200 text-slate-700 hover:bg-slate-50' : 'border-neutral-700 text-white hover:bg-neutral-800'
      }`}>
        <User className="w-5 h-5 text-orange-500" /> Continue as Guest
      </button>

      <button
        onClick={() => setIsRegister(!isRegister)}
        className={`w-full text-center text-sm ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}
      >
        {isRegister ? (
          <>Already have an account? <span className="text-orange-500 font-bold hover:text-orange-600">Sign In</span></>
        ) : (
          <>New to AR Study Companion? <span className="text-orange-500 font-bold hover:text-orange-600">Sign Up</span></>
        )}
      </button>
    </div>
  );
}
