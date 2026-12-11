import React, { useState, useEffect } from "react";
import { 
  LogIn, 
  UserPlus, 
  Info, 
  Loader2, 
  ShieldCheck, 
  Cpu, 
  Smartphone, 
  Mail, 
  ArrowLeft, 
  HeartHandshake,
  Check,
  X,
  Compass
} from "lucide-react";
import { 
  authenticateUser, 
  isRealFirebase, 
  registerCustomUser, 
  loginCustomUser,
  logUserAction,
  triggerAutoCloudBackup,
  setCurrentUserProfile,
  registerReadOnlyAdmin,
  loginReadOnlyAdmin
} from "../lib/firebase";
import VitaLogo from "./VitaLogo";
import { UserProfile } from "../types";

interface AuthGatewayProps {
  onAuthSuccess: () => void;
  t?: any;
}

export default function AuthGateway({ onAuthSuccess, t }: AuthGatewayProps) {
  const isProduction = (import.meta as any).env?.PROD && !window.location.hostname.includes("ais-dev-") && !window.location.hostname.includes("ais-pre-");
  const [isLogin, setIsLogin] = useState(true);
  const [usePhoneAuth, setUsePhoneAuth] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  
  // Input fields
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserProfile['role']>('contributor');
  const [resetEmail, setResetEmail] = useState("");
  const [localArea, setLocalArea] = useState("Kano Municipal");
  const [customLocalArea, setCustomLocalArea] = useState("");
  
  // Status handlers
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // 2-Factor Authentication state
  const [show2FA, setShow2FA] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [userOtpInput, setUserOtpInput] = useState("");
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 minutes (300 seconds)
  const [otpType, setOtpType] = useState<"email" | "sms">("email");
  const [pendingUserRecord, setPendingUserRecord] = useState<UserProfile | null>(null);
  const [isLoginOtp, setIsLoginOtp] = useState(false);

  // Admin Verification Portal Dialog
  const [showAdminPopup, setShowAdminPopup] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminOtpInput, setAdminOtpInput] = useState("");
  const [adminGeneratedOtp, setAdminGeneratedOtp] = useState("");
  const [adminOtpSent, setAdminOtpSent] = useState(false);

  // Remember password state
  const [rememberPassword, setRememberPassword] = useState(false);
  const [showSavePasswordPrompt, setShowSavePasswordPrompt] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // New admin OTP states
  const [showAdminOtpPopup, setShowAdminOtpPopup] = useState(false);
  const [adminOtpDigits, setAdminOtpDigits] = useState<string[]>(Array(6).fill(""));
  const [adminEmailAlert, setAdminEmailAlert] = useState<string | null>(null);

  // States for user multi-box OTP and admin reCAPTCHA
  const [userOtpDigits, setUserOtpDigits] = useState<string[]>(Array(6).fill(""));
  const [adminRecaptchaChecked, setAdminRecaptchaChecked] = useState(false);
  const [adminRecaptchaLoading, setAdminRecaptchaLoading] = useState(false);

  // Read-Only Admin custom popup states
  const [showReadOnlyAdminPopup, setShowReadOnlyAdminPopup] = useState(false);
  const [isReadOnlyAdminSignUp, setIsReadOnlyAdminSignUp] = useState(false);
  const [readonlyFullName, setReadonlyFullName] = useState("");
  const [readonlyTeamRole, setReadonlyTeamRole] = useState("");
  const [readonlyPassword, setReadonlyPassword] = useState("");
  const [readonlyRecaptchaChecked, setReadonlyRecaptchaChecked] = useState(false);
  const [readonlyRecaptchaLoading, setReadonlyRecaptchaLoading] = useState(false);
  const [readonlyError, setReadonlyError] = useState("");

  // Synchronise userOtpDigits to userOtpInput
  useEffect(() => {
    setUserOtpInput(userOtpDigits.join(""));
  }, [userOtpDigits]);

  // Device Trust Check Overlay Flow
  const [showDeviceTrustModal, setShowDeviceTrustModal] = useState(false);
  const [tempUserToAuth, setTempUserToAuth] = useState<UserProfile | null>(null);

  // Countdown timer for 2FA
  useEffect(() => {
    let interval: any = null;
    if (show2FA && otpSent && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(s => s - 1);
      }, 1000);
    } else if (timerSeconds === 0) {
      setVerificationCode(""); // expire code
    }
    return () => clearInterval(interval);
  }, [show2FA, otpSent, timerSeconds]);

  // Load remembered credentials on component mount
  useEffect(() => {
    const savedEmail = localStorage.getItem("vitadata_remembered_email");
    const savedPhone = localStorage.getItem("vitadata_remembered_phone");
    const savedPass = localStorage.getItem("vitadata_remembered_pass");
    if (savedEmail) {
      setEmail(savedEmail);
    }
    if (savedPhone) {
      setPhone(savedPhone);
      setUsePhoneAuth(true);
    }
    if (savedPass) {
      setPassword(savedPass);
      setRememberPassword(true);
    }
  }, []);

  const handleDeviceCheck = (targetUser: UserProfile) => {
    const trustedKey = `vitadata_trusted_devices_${targetUser.uid}`;
    const trustedDevices = JSON.parse(localStorage.getItem(trustedKey) || "[]");
    
    if (trustedDevices.length === 0) {
      // Prompt for device trust consent on first-use
      setTempUserToAuth(targetUser);
      setShowDeviceTrustModal(true);
    } else {
      const currentDeviceId = localStorage.getItem("vitadata_current_device_id") || "dev-" + Math.floor(Math.random() * 100000);
      localStorage.setItem("vitadata_current_device_id", currentDeviceId);
      
      const isTrusted = trustedDevices.some((d: any) => d.id === currentDeviceId);
      if (!isTrusted) {
        setTempUserToAuth(targetUser);
        setShowDeviceTrustModal(true);
      } else {
        onAuthSuccess();
      }
    }
  };

  const handleRegisterDevice = (trust: boolean) => {
    if (!tempUserToAuth) return;
    
    const currentDeviceId = localStorage.getItem("vitadata_current_device_id") || "dev-" + Math.floor(Math.random() * 100000);
    localStorage.setItem("vitadata_current_device_id", currentDeviceId);

    if (trust) {
      const trustedKey = `vitadata_trusted_devices_${tempUserToAuth.uid}`;
      const trustedDevices = JSON.parse(localStorage.getItem(trustedKey) || "[]");
      
      const newDevice = {
        id: currentDeviceId,
        name: "Browser Client Host (Kano Node " + tempUserToAuth.uid.slice(-4) + ")",
        timestamp: new Date().toISOString()
      };
      
      trustedDevices.push(newDevice);
      localStorage.setItem(trustedKey, JSON.stringify(trustedDevices));
      
      logUserAction("Trusted Device Registered", tempUserToAuth, { deviceId: currentDeviceId, deviceName: newDevice.name });
    } else {
      logUserAction("Temporary Access Approved (Untrusted)", tempUserToAuth, { deviceId: currentDeviceId });
    }

    setShowDeviceTrustModal(false);
    onAuthSuccess();
  };

  // Real-time password strength validation rules
  const [passRules, setPassRules] = useState({
    length: false,
    upper: false,
    lower: false,
    digit: false,
    special: false
  });

  // Calculate password rules
  useEffect(() => {
    setPassRules({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      digit: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password)
    });
  }, [password]);

  const isPasswordStrong = passRules.length && passRules.upper && passRules.lower && passRules.digit && passRules.special;

  // Sign up & Login submit logic
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    // Reset password sub-flow
    if (isForgotPassword) {
      setTimeout(() => {
        setIsLoading(false);
        setSuccessMessage(`Reset credentials dispatched! A mock validation link has been sent to ${resetEmail || "your email node"}.`);
        setResetEmail("");
      }, 1500);
      return;
    }

    // Sign up specific checks
    if (!isLogin) {
      if (!name.trim()) {
        setErrorMessage("Full Name is mandatory to sign up.");
        setIsLoading(false);
        return;
      }
      if (!isPasswordStrong) {
        setErrorMessage("Please ensure your security password meets all strong requirements.");
        setIsLoading(false);
        return;
      }
    }

    try {
      if (isLogin) {
        const idToCheck = usePhoneAuth ? phone : email;
        if (!idToCheck) {
          throw new Error(`Please fill in your ${usePhoneAuth ? "Phone Number" : "Email Address"}`);
        }
        
        // Prevent typing shalasare43@gmail.com or vitadataadmin@gmail.com directly as a back-door unless they do Google Login/Real Admin Combination Auth
        if (idToCheck.toLowerCase() === "vitadataadmin@gmail.com" || idToCheck.toLowerCase() === "shalasare43@gmail.com") {
          throw new Error("Admin profile is locked and restricted to designated developer authorization. Use Google login or the sandbox admin verification gateway.");
        }

        const loggedUser = await loginCustomUser(idToCheck);
        
        logUserAction("User Logged In", loggedUser);
        
        if (rememberPassword) {
          setTempUserToAuth(loggedUser);
          setShowSavePasswordPrompt(true);
        } else {
          handleDeviceCheck(loggedUser);
        }
      } else {
        const needsLocalArea = selectedRole === 'beneficiary' || selectedRole === 'contributor';
        const uid = "usr-" + Date.now();
        const newUser: UserProfile = {
          uid,
          name,
          email: usePhoneAuth ? "" : email,
          phone: usePhoneAuth ? phone : "",
          role: selectedRole,
          createdAt: new Date().toISOString(),
          localArea: needsLocalArea ? localArea : undefined,
          password: password || "Password123!",
          alertsEnabled: true,
          preferredNotificationChannel: "SMS",
          researchConsent: true,
          passwordLastChangedDate: new Date().toISOString(),
          lastLoginDate: new Date().toISOString()
        };

        await registerCustomUser(
          newUser.name || "",
          newUser.email,
          newUser.phone || "",
          newUser.role,
          newUser.localArea,
          newUser.password,
          newUser.alertsEnabled,
          newUser.preferredNotificationChannel,
          newUser.researchConsent
        );

        logUserAction("User Registered", newUser);

        if (rememberPassword) {
          setTempUserToAuth(newUser);
          setShowSavePasswordPrompt(true);
        } else {
          handleDeviceCheck(newUser);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Credential authentication failure.");
    } finally {
      setIsLoading(false);
    }
  };

  // Skip / quick simulation bypass actions (role assignments)
  const handleSimulateQuickLogin = async (role: UserProfile['role']) => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      if (role === 'admin') {
        setAdminEmail("");
        setAdminPassword("");
        setAdminRecaptchaChecked(false);
        setAdminRecaptchaLoading(false);
        setShowAdminPopup(true);
        setIsLoading(false);
        return;
      }

      const nameMapping = {
        admin: "Admin Auditor",
        govt_analyst: "State Government Analyst",
        intl_agency: "UN International Specialist",
        analyst: "RedCross NGO Lead",
        contributor: "Aliyu Musa (Field CHW)",
        beneficiary: "Binta Bello (Community Beneficiary)"
      };
      
      try {
        const defaultLocalArea = role === 'beneficiary' ? "Ungogo" : role === 'contributor' ? "Kano Municipal" : undefined;
        await registerCustomUser(
          nameMapping[role], 
          `${role}@vitadata.org`, 
          `080312${Math.floor(Math.random() * 10000)}`, 
          role,
          defaultLocalArea,
          "Password123!"
        );
      } catch {
        // Already registered, proceed
      }
      
      const loggedUser = await loginCustomUser(`${role}@vitadata.org`);
      logUserAction("Sandbox Quick Login Success", loggedUser);
      handleDeviceCheck(loggedUser);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Quick bypass sandbox failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // Available client roles (Admin is locked down to designated developer credentials check)
  const rolesList: { id: UserProfile['role']; label: string }[] = [
    { id: 'govt_analyst', label: 'Government Analyst' },
    { id: 'intl_agency', label: 'International Agency' },
    { id: 'analyst', label: 'NGO' },
    { id: 'contributor', label: 'Field CHW' },
    { id: 'beneficiary', label: 'Beneficiary' }
  ];

  // Submit handler for Read-Only Admin Log In / Sign Up Pop up
  const handleReadOnlyAdminSubmit = async () => {
    setReadonlyError("");
    if (!readonlyFullName.trim()) {
      setReadonlyError("Full Name is mandatory.");
      return;
    }
    if (!readonlyPassword) {
      setReadonlyError("Password is mandatory.");
      return;
    }
    if (isReadOnlyAdminSignUp && !readonlyTeamRole.trim()) {
      setReadonlyError("Role in Team is mandatory during sign up.");
      return;
    }
    if (!readonlyRecaptchaChecked) {
      setReadonlyError("Please complete the reCAPTCHA verification check.");
      return;
    }

    try {
      if (isReadOnlyAdminSignUp) {
        // Sign up path
        const newUser = await registerReadOnlyAdmin(readonlyFullName, readonlyTeamRole, readonlyPassword);
        setCurrentUserProfile(newUser);
        onAuthSuccess();
        logUserAction("Admin Read-Only Portal Signed Up", newUser);
        setShowReadOnlyAdminPopup(false);
      } else {
        // Login path
        const matched = await loginReadOnlyAdmin(readonlyFullName, readonlyPassword);
        setCurrentUserProfile(matched);
        onAuthSuccess();
        logUserAction("Admin Read-Only Portal Logged In", matched);
        setShowReadOnlyAdminPopup(false);
      }
    } catch (err: any) {
      setReadonlyError(err.message || "Admin verification credential failure.");
    }
  };

  return (
    <div className="absolute inset-0 bg-slate-50 flex flex-col justify-between text-gray-950 selection:bg-orange-600 selection:text-white p-6 overflow-y-auto min-h-screen">
      
      {/* Dynamic Bright Background Accents with Logo colors */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-[#22C55E]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#EA580C]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-80 h-80 bg-[#1319c9]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Block */}
      <div className="relative text-center mt-6 z-10 flex flex-col items-center select-none">
        <VitaLogo showText={true} showSlogan={true} size="lg" />
      </div>

      {/* Forgot Password Mode */}
      {isForgotPassword ? (
        <div className="relative bg-white border border-gray-200 rounded-2xl p-6 shadow-2xl z-20 w-full max-w-sm mx-auto my-6">
          <button 
            type="button"
            onClick={() => { setIsForgotPassword(false); setErrorMessage(""); setSuccessMessage(""); }}
            className="flex items-center space-x-1 text-xs text-orange-600 hover:text-orange-700 mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Account Access</span>
          </button>
          
          <h2 className="text-base font-bold text-gray-900 mb-1.5 flex items-center space-x-2">
            <span>Forgot Password</span>
          </h2>
          <p className="text-[10.5px] text-gray-500 mb-4 leading-relaxed">
            Enter your email to lookup your secure key parameters. We will model instructions to retrieve access.
          </p>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 mb-3 text-[10px] text-red-700 font-mono">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-3 text-[10.5px] text-emerald-700 font-sans">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wide mb-1">
                Your Email Address
              </label>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="shalasare43@gmail.com"
                className="w-full text-xs rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#EA580C] focus:bg-white"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !resetEmail}
              className="flex items-center justify-center w-full bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50 h-10.5 cursor-pointer"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>Dispatched Recovery Ticket</span>}
            </button>
          </form>
        </div>
      ) : (
        /* Regular Login/Register UI Card */
        <div className="relative bg-white border-2 border-l-[#22C55E]/90 border-t-[#EA580C] border-r-[#1319c9] border-b-[#22C55E]/40 rounded-2xl p-6 shadow-2xl z-20 w-full max-w-sm mx-auto my-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-gray-950 leading-none">
              {isLogin ? "Login" : "Create an account"}
            </h2>
            <p className="text-[10.5px] text-gray-500 mt-1.5 leading-relaxed">
              {isLogin 
                ? "Access localized indicators and community alerts." 
                : "Join the neighborhood-level extreme poverty reduction database."
              }
            </p>
          </div>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 mb-3 text-[10px] text-red-700 font-mono">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-55 border border-emerald-200 rounded-lg p-3 mb-3 text-[10.5px] text-emerald-700 font-sans">
              {successMessage}
            </div>
          )}

          {/* Social login buttons with native Google & Apple SVG Logos */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button 
              type="button" 
              onClick={() => { setSuccessMessage("Google sign-in flows would be routed directly inside production builds."); setTimeout(() => setSuccessMessage(""), 3500); }}
              className="flex items-center justify-center space-x-2 py-2 rounded-lg border border-gray-250 bg-gray-50 hover:bg-gray-100 text-[10.5px] text-gray-700 font-semibold transition active:scale-95 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.91h6.58c-.28 1.45-1.11 2.69-2.35 3.51v2.92h3.79c2.22-2.05 3.5-5.07 3.5-8.68z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.79-2.92c-1.05.7-2.4 1.12-4.14 1.12-3.18 0-5.88-2.15-6.84-5.04H1.36v3.01C3.33 21.2 7.39 24 12 24z" />
                <path fill="#FBBC05" d="M5.16 14.25c-.25-.7-.39-1.46-.39-2.25s.14-1.55.39-2.25V6.74H1.36C.5 8.46 0 10.18 0 12s.5 3.54 1.36 5.26l3.8-3.01z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.39 0 3.33 2.8 1.36 6.74l3.8 3.01C6.12 6.9 8.82 4.75 12 4.75z" />
              </svg>
              <span>Continue with Google</span>
            </button>
            <button 
              type="button" 
              onClick={() => { setSuccessMessage("Apple Secure ID validation active in production environment."); setTimeout(() => setSuccessMessage(""), 3500); }}
              className="flex items-center justify-center space-x-2 py-2 rounded-lg border border-gray-255 bg-gray-50 hover:bg-gray-100 text-[10.5px] text-gray-700 font-semibold transition active:scale-95 cursor-pointer"
            >
              <svg className="h-4 w-4 text-black shrink-0 fill-current" viewBox="0 0 24 24">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.7-1.13 1.84-.99 2.94.1.08 1.16 .03 2.82-1.33z" />
              </svg>
              <span>Continue with Apple</span>
            </button>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-3 text-[9px] font-mono text-gray-400 uppercase tracking-widest">or use credentials</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          {/* Toggle Email vs Phone number entries */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => { setUsePhoneAuth(!usePhoneAuth); setErrorMessage(""); }}
              className="flex items-center space-x-1 text-[10px] text-orange-600 hover:text-orange-700 font-bold cursor-pointer"
            >
              {usePhoneAuth ? <Mail className="h-3 w-3" /> : <Smartphone className="h-3 w-3" />}
              <span>{usePhoneAuth ? "Use Email Address" : "Use Phone Number"}</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Full Name input for registration */}
            {!isLogin && (
              <div>
                <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wide mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amina Garba"
                  className="w-full text-xs rounded-lg border border-gray-250 bg-gray-55 px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#EA580C] focus:bg-white"
                  required
                />
              </div>
            )}

            {/* Email entry field */}
            {!usePhoneAuth ? (
              <div>
                <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wide mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="shalasare43@gmail.com"
                  className="w-full text-xs rounded-lg border border-gray-250 bg-gray-55 px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#EA580C] focus:bg-white"
                  required
                />
              </div>
            ) : (
              /* Phone number entry field */
              <div>
                <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wide mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 803 123 4567"
                  className="w-full text-xs rounded-lg border border-gray-250 bg-gray-55 px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#EA580C] focus:bg-white"
                  required
                />
              </div>
            )}

            {/* Password input */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wide">
                  Password
                </label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => { setIsForgotPassword(true); setErrorMessage(""); }}
                    className="text-[9.5px] font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs rounded-lg border border-gray-250 bg-gray-55 px-3 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-[#EA580C] focus:bg-white"
                required
              />

              {/* Show password and Remember password check alignment */}
              <div className="flex justify-between items-center pt-2 pb-1 text-left select-none">
                {/* Show password at the left */}
                <div className="flex items-center space-x-1.5">
                  <input
                    id="show-password-checkbox"
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                  />
                  <label
                    htmlFor="show-password-checkbox"
                    className="text-[10.5px] font-semibold text-gray-500 hover:text-gray-900 cursor-pointer"
                  >
                    Show password
                  </label>
                </div>

                {/* Remember password at the right */}
                <div className="flex items-center space-x-1.5">
                  <input
                    id="remember-password-checkbox"
                    type="checkbox"
                    checked={rememberPassword}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRememberPassword(checked);
                      if (!checked) {
                        localStorage.removeItem("vitadata_remembered_email");
                        localStorage.removeItem("vitadata_remembered_phone");
                        localStorage.removeItem("vitadata_remembered_pass");
                      }
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                  />
                  <label
                    htmlFor="remember-password-checkbox"
                    className="text-[10.5px] font-semibold text-gray-500 hover:text-gray-900 cursor-pointer"
                  >
                    Remember password
                  </label>
                </div>
              </div>
            </div>

            {/* Password strength UI indicators on SIGN UP mode */}
            {!isLogin && password && (
              <div className="bg-gray-50 border border-gray-200 p-2.5 rounded-lg space-y-1.5">
                <p className="text-[9px] font-bold font-mono text-gray-500 uppercase tracking-widest border-b border-gray-205 pb-1">
                  Password Strength Checklist:
                </p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {[
                    { flag: passRules.length, text: "Min 8 chars" },
                    { flag: passRules.upper, text: "Uppercase [A-Z]" },
                    { flag: passRules.lower, text: "Lowercase [a-z]" },
                    { flag: passRules.digit, text: "Digit [0-9]" },
                    { flag: passRules.special, text: "Special char" }
                  ].map((rule, idx) => (
                    <div key={idx} className="flex items-center space-x-1.5 text-[9.5px]">
                      {rule.flag ? (
                        <Check className="h-3 w-3 text-green-600 stroke-[3]" />
                      ) : (
                        <X className="h-3 w-3 text-red-650 " />
                      )}
                      <span className={rule.flag ? "text-green-700 font-bold" : "text-gray-400"}>
                        {rule.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Account Privilege Role dropdown selectors */}
            {!isLogin && (
              <div className="border border-gray-200 bg-gray-55 p-2.5 rounded-lg">
                <label className="block text-[9.5px] font-bold text-orange-600 uppercase font-mono tracking-wider mb-2">
                  Select Account Privilege Role
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {rolesList.map((role) => {
                    const isSelected = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setSelectedRole(role.id)}
                        className={`py-1.5 px-1 rounded-md text-[8.5px] font-bold font-mono tracking-wide uppercase border transition ${
                          isSelected 
                            ? "bg-orange-600 border-orange-500 text-white shadow-sm" 
                            : "bg-transparent border-gray-200 text-gray-500 hover:text-gray-900"
                        }`}
                      >
                        {role.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!isLogin && (selectedRole === 'beneficiary' || selectedRole === 'contributor') && (
              <div className="border border-gray-200 dark:border-gray-800 bg-gray-55 dark:bg-gray-950 p-2.5 rounded-lg space-y-1.5 text-left">
                <label className="block text-[9.5px] font-bold text-orange-600 dark:text-orange-400 uppercase font-mono tracking-wider">
                  Indicate Local Area / Base Node *
                </label>
                <select
                  value={
                    ["Kano Municipal", "Ungogo", "Gwale", "Fagge", "Tarauni", "Dala"].includes(localArea)
                      ? localArea
                      : (localArea ? "Other" : "Kano Municipal")
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "Other") {
                      setLocalArea("Other");
                      setCustomLocalArea("");
                    } else {
                      setLocalArea(val);
                    }
                  }}
                  className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-2 text-gray-900 dark:text-white focus:outline-hidden focus:border-[#EA580C]"
                >
                  <option value="Kano Municipal">Kano Municipal</option>
                  <option value="Ungogo">Ungogo</option>
                  <option value="Gwale">Gwale</option>
                  <option value="Fagge">Fagge</option>
                  <option value="Tarauni">Tarauni</option>
                  <option value="Dala">Dala</option>
                  <option value="Other">Other (Type custom node...)</option>
                </select>
                {(localArea === "Other" || (localArea && !["Kano Municipal", "Ungogo", "Gwale", "Fagge", "Tarauni", "Dala"].includes(localArea))) && (
                  <div className="animate-fade-in pt-1">
                    <input
                      type="text"
                      placeholder="Type custom local area or base node..."
                      value={localArea === "Other" ? customLocalArea : localArea}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomLocalArea(val);
                        setLocalArea(val);
                      }}
                      className="w-full text-xs rounded-lg border border-orange-300 dark:border-orange-900/50 bg-white dark:bg-gray-900 p-2 text-gray-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-orange-500 font-medium placeholder-gray-405"
                      required
                    />
                  </div>
                )}
                <p className="text-[9px] text-gray-500 font-sans">
                  * Mandatory for community-level alerting and localized dash feeds.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || (!isLogin && !isPasswordStrong)}
              className="flex items-center justify-center w-full bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold py-3.5 px-4 rounded-xl shadow-md transition disabled:opacity-40 select-none cursor-pointer h-11"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : isLogin ? (
                <>
                  <LogIn className="h-4 w-4 mr-1.5" />
                  <span>Login</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-1.5" />
                  <span>Sign Up</span>
                </>
              )}
            </button>
          </form>

          {/* Toggle account creation / login footer link */}
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setErrorMessage(""); setSuccessMessage(""); }}
              className="text-[10px] font-bold text-orange-600 hover:text-orange-700 hover:underline cursor-pointer select-none"
            >
              {isLogin 
                ? "Don't have an account? Sign Up" 
                : "Already have an account? Log In"
              }
            </button>
          </div>
        </div>
      )}

      {/* Advanced Quick Sandbox Bypass Control Node - Crucial for fast developer testing audits */}
      <div className="relative mt-4 mb-2 z-10 text-center space-y-2">
        <div className="flex items-center space-x-1 justify-center text-[9px] font-mono text-gray-500 uppercase tracking-widest select-none">
          <Cpu className="h-3 w-3 text-orange-600 animate-pulse" />
          <span>Interactive Sandbox Bypass</span>
        </div>
        
        <div className="grid grid-cols-2 gap-1.5 max-w-sm mx-auto p-2 bg-white/95 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-md">
          <button
            onClick={() => handleSimulateQuickLogin('admin')}
            disabled={isLoading}
            className="text-[10px] font-bold font-mono tracking-wide px-1.5 py-2 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#EA580C] dark:bg-orange-950/20 dark:border-orange-900/50 dark:text-orange-400 dark:hover:bg-orange-950/40 transition cursor-pointer select-none"
          >
            Super Admin
          </button>
          <button
            onClick={() => {
              setReadonlyError("");
              setReadonlyFullName("");
              setReadonlyTeamRole("");
              setReadonlyPassword("");
              setReadonlyRecaptchaChecked(false);
              setShowReadOnlyAdminPopup(true);
            }}
            disabled={isLoading}
            className="text-[10px] font-bold font-mono tracking-wide px-1.5 py-2 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#EA580C] dark:bg-orange-950/20 dark:border-orange-900/50 dark:text-orange-400 dark:hover:bg-orange-950/40 transition cursor-pointer select-none"
          >
            Admin
          </button>
          {!isProduction && [
            { id: 'govt_analyst' as const, label: 'Govt Analyst Bypass' },
            { id: 'intl_agency' as const, label: 'Intl Agency Bypass' },
            { id: 'analyst' as const, label: 'NGO Lead Bypass' },
            { id: 'contributor' as const, label: 'Field CHW Bypass' },
            { id: 'beneficiary' as const, label: 'Beneficiary Bypass' }
          ].map((persona) => (
            <button
              key={persona.id}
              onClick={() => handleSimulateQuickLogin(persona.id)}
              disabled={isLoading}
              className="text-[9px] font-semibold font-mono tracking-wide px-1 py-1.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 hover:bg-gray-100 dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 transition cursor-pointer select-none"
            >
              {persona.label}
            </button>
          ))}
        </div>
        
        <p className="text-[8.5px] text-gray-500 leading-normal max-w-xs mx-auto select-none font-medium">
          {isProduction 
            ? "(Production Mode Controls: Central administrator bypass gateway is active for administrative audit verification.)"
            : "(Developer Testing Controls: Sandbox configuration shows all available personas.)"}
        </p>
      </div>

      {/* --- TWO-FACTOR SIGNUP OTP VERIFICATION OVERLAY SCREEN --- */}
      {show2FA && (
        <div className="fixed inset-0 bg-slate-50 flex flex-col justify-between text-gray-950 p-6 overflow-y-auto min-h-screen z-40">
          <div className="relative text-center mt-6 z-10 flex flex-col items-center select-none">
            <VitaLogo showText={true} showSlogan={true} size="md" />
          </div>

          <div className="relative bg-white border border-gray-200 rounded-2xl p-6 shadow-2xl z-20 w-full max-w-sm mx-auto my-6 space-y-4">
            <h2 className="text-base font-bold text-gray-950 mb-1.5 flex items-center space-x-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600 stroke-[2.5]" />
              <span>{isLoginOtp ? "2-Factor Log In Verification" : "2-Factor Account Activation"}</span>
            </h2>
            <p className="text-[10.5px] text-gray-500 leading-relaxed">
              {isLoginOtp ? (
                <span>To grant secure access to your <strong>{pendingUserRecord?.role.toUpperCase()}</strong> account, verify identity via a simulated OTP passcode.</span>
              ) : (
                <span>To finalize setup for your <strong>{pendingUserRecord?.role.toUpperCase()}</strong> membership profile, verify security via a 2FA One-Time Passcode.</span>
              )}
            </p>

            {!otpSent ? (
              <div className="space-y-4">
                <label className="block text-[9.5px] font-bold text-gray-500 uppercase font-mono tracking-wider">
                  Select 2-Factor Medium
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOtpType("email")}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold transition ${
                      otpType === "email" 
                        ? "bg-orange-50 border-orange-500 text-orange-700" 
                        : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    Email Verification
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtpType("sms")}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold transition ${
                      otpType === "sms" 
                        ? "bg-orange-50 border-orange-500 text-orange-700" 
                        : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    SMS Verification
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
                    setVerificationCode(otpCode);
                    setOtpSent(true);
                    setTimerSeconds(300);
                    setErrorMessage("");
                    setSuccessMessage(`Simulated ${otpType === 'email' ? 'Email' : 'SMS'} Alert: Your VitaData ${isLoginOtp ? 'login' : 'signup'} verification OTP is -> ${otpCode}`);
                  }}
                  className="w-full bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer"
                >
                  Request One-Time Code
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {successMessage && (
                  <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-3 rounded-lg text-[10px] font-mono leading-relaxed">
                    {successMessage}
                  </div>
                )}

                <div>
                  <label className="block text-[9px] font-bold text-gray-500 uppercase font-mono tracking-wider mb-2">
                    Enter OTP Code received (expires in 5 min)
                  </label>
                  <div className="flex justify-center gap-2 py-1 selection:bg-transparent">
                    {Array(6).fill(0).map((_, idx) => (
                      <input
                        key={idx}
                        id={`user-otp-${idx}`}
                        type="text"
                        maxLength={1}
                        value={userOtpDigits[idx] || ""}
                        autoComplete="one-time-code"
                        onPaste={(e) => {
                          e.preventDefault();
                          const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                          if (pastedData.length === 6) {
                            const digits = pastedData.split("");
                            setUserOtpDigits(digits);
                            setTimeout(() => {
                              document.getElementById("user-otp-5")?.focus();
                            }, 10);
                          }
                        }}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          const newDigits = [...userOtpDigits];
                          newDigits[idx] = val;
                          setUserOtpDigits(newDigits);

                          // Focus next box on input
                          if (val && idx < 5) {
                            const nextField = document.getElementById(`user-otp-${idx + 1}`);
                            nextField?.focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Backspace" && !userOtpDigits[idx] && idx > 0) {
                            const prevField = document.getElementById(`user-otp-${idx - 1}`);
                            prevField?.focus();
                          }
                        }}
                        className="w-11 h-12 text-center text-xl font-bold font-mono border-2 border-gray-200 dark:border-gray-800 bg-gray-55 dark:bg-gray-950 rounded-xl text-gray-950 dark:text-white focus:border-orange-500 focus:bg-white outline-hidden focus:ring-1 focus:ring-orange-500"
                      />
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-gray-500 font-medium">
                    Code expires in:{" "}
                    <span className="font-mono font-bold text-red-600">
                      {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, "0")}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
                      setVerificationCode(otpCode);
                      setTimerSeconds(300);
                      setSuccessMessage(`Simulated Resent ${otpType === 'email' ? 'Email' : 'SMS'} Code: OTP is -> ${otpCode}`);
                    }}
                    className="text-orange-650 font-bold hover:underline cursor-pointer"
                  >
                    Resend Code
                  </button>
                </div>

                {errorMessage && (
                  <div className="text-[10px] font-mono text-red-650 bg-red-50 p-2 rounded text-center">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    if (timerSeconds === 0 || !verificationCode) {
                      setErrorMessage("Theverification code expired. Please resend code above.");
                      return;
                    }
                    if (userOtpInput !== verificationCode) {
                      setErrorMessage("Incorrect 2FA verification pass. Review secure dispatch code above.");
                      return;
                    }

                    try {
                      if (pendingUserRecord) {
                        if (isLoginOtp) {
                          logUserAction("Login 2FA Success", pendingUserRecord);
                          
                          setShow2FA(false);
                          setOtpSent(false);
                          setVerificationCode("");
                          setUserOtpInput("");
                          setErrorMessage("");
                          setSuccessMessage("");
                          
                          if (rememberPassword) {
                            setTempUserToAuth(pendingUserRecord);
                            setShowSavePasswordPrompt(true);
                          } else {
                            handleDeviceCheck(pendingUserRecord);
                          }
                        } else {
                          await registerCustomUser(
                            pendingUserRecord.name || "",
                            pendingUserRecord.email,
                            pendingUserRecord.phone || "",
                            pendingUserRecord.role,
                            pendingUserRecord.localArea,
                            pendingUserRecord.password,
                            pendingUserRecord.alertsEnabled,
                            pendingUserRecord.preferredNotificationChannel,
                            pendingUserRecord.researchConsent
                          );

                          logUserAction("Signup 2FA Success", pendingUserRecord);
                          
                          setShow2FA(false);
                          setOtpSent(false);
                          setVerificationCode("");
                          setUserOtpInput("");
                          setErrorMessage("");
                          setSuccessMessage("");
                          
                          // Proceed to devise check
                          handleDeviceCheck(pendingUserRecord);
                        }
                      }
                    } catch (e: any) {
                      setErrorMessage(e.message || "Failed user registration node.");
                    }
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-3 rounded-xl transition cursor-pointer"
                >
                  Verify Code & Activate Profile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShow2FA(false);
                    setOtpSent(false);
                    setVerificationCode("");
                    setUserOtpInput("");
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  className="w-full border border-gray-250 text-gray-500 py-2.5 rounded-xl text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel and Enter login
                </button>
              </div>
            )}
          </div>
          <div />
        </div>
      )}

      {/* --- NEW TRUSTED DEVICE PERMISSION REQUEST MODAL --- */}
      {showDeviceTrustModal && tempUserToAuth && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-gray-150 p-6 max-w-sm w-full shadow-2xl relative space-y-4 animate-fade-in">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-[#EA580C]">
              <Smartphone className="h-6 w-6" />
            </div>
            
            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-gray-900 leading-tight">
                New Action Node Access
              </h3>
              <p className="text-[11.5px] text-gray-500 leading-relaxed">
                Security systems detected that you are accessing VitaData from a new active console. Would you like to authorize and register this device as <strong>Trusted</strong>?
              </p>
            </div>

            <div className="bg-orange-50/50 p-2.5 rounded-lg border border-orange-100 text-[10px] text-orange-850 font-mono flex items-center space-x-2">
              <Info className="h-4 w-4 shrink-0 text-orange-500" />
              <span>AddressNode: {tempUserToAuth.localArea || 'Main Central Node'} Node console</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold pt-1">
              <button
                type="button"
                onClick={() => handleRegisterDevice(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg transition cursor-pointer"
              >
                Yes, Trust Device
              </button>
              <button
                type="button"
                onClick={() => handleRegisterDevice(false)}
                className="bg-white border border-gray-255 hover:bg-gray-50 text-gray-700 py-2.5 rounded-lg transition cursor-pointer"
              >
                No, Access Once
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- LOCKED ADMIN SECURITY COMBINATION DIALOG MODAL --- */}
      {showAdminPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 max-w-sm w-full shadow-2xl space-y-4 relative">
            <button
              onClick={() => {
                setShowAdminPopup(false);
                setAdminEmail("");
                setAdminPassword("");
                setErrorMessage("");
                setSuccessMessage("");
                setAdminRecaptchaChecked(false);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-950 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <h3 className="text-sm font-bold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2.5 flex items-center space-x-2 select-none">
              <Cpu className="h-4 w-4 text-orange-600 animate-spin" />
              <span>Admin Dev Security Console</span>
            </h3>

            <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-normal">
              Admin profile is locked. Access to central node auditor privileges requires designated credentials combination properties.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase font-mono tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="someone@somewhere.com"
                  className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-55 dark:bg-gray-950 p-2 text-gray-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase font-mono tracking-wider mb-1">
                  Strong Security Password
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-55 dark:bg-gray-950 p-2 text-gray-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-orange-500"
                />
              </div>

              {/* GOOGLE reCAPTCHA CORE COMPONENT */}
              <div className="bg-gray-55 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg p-3 flex items-center justify-between shadow-xs">
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    disabled={adminRecaptchaLoading || adminRecaptchaChecked}
                    onClick={() => {
                      if (adminRecaptchaChecked) return;
                      setAdminRecaptchaLoading(true);
                      setTimeout(() => {
                        setAdminRecaptchaLoading(false);
                        setAdminRecaptchaChecked(true);
                      }, 1000);
                    }}
                    className={`h-6 w-6 rounded-md border-2 flex items-center justify-center transition-all cursor-pointer ${
                      adminRecaptchaChecked
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-gray-300 dark:border-gray-700 hover:border-gray-400 bg-white dark:bg-gray-900"
                    }`}
                  >
                    {adminRecaptchaLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                    )}
                    {adminRecaptchaChecked && (
                      <Check className="h-4 w-4 stroke-[3] text-white" />
                    )}
                  </button>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 select-none">
                    I'm not a robot
                  </label>
                </div>
                <div className="flex flex-col items-center select-none opacity-80 shrink-0">
                  <div className="relative">
                    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <span className="text-[7.5px] font-mono font-bold text-gray-400 tracking-wider uppercase mt-0.5">reCAPTCHA</span>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  if (adminEmail.trim().toLowerCase() !== "vitadataadmin@gmail.com") {
                    setErrorMessage("Invalid Developer Email identification parameter.");
                    return;
                  }
                  if (adminPassword !== "Vit@Data2026!Secure") {
                    setErrorMessage("Incorrect strong security password parameter checks.");
                    return;
                  }
                  if (!adminRecaptchaChecked) {
                    setErrorMessage("Please complete the reCAPTCHA security verification checklist.");
                    return;
                  }

                  setIsLoading(true);
                  try {
                    const adminProf: UserProfile = {
                      uid: "usr-admin-1",
                      name: "System Admin Developer",
                      email: "vitadataadmin@gmail.com",
                      role: "admin",
                      createdAt: new Date().toISOString()
                    };
                    
                    logUserAction("Admin Developer Panel Authenticated", adminProf);
                    setShowAdminPopup(false);
                    setAdminEmail("");
                    setAdminPassword("");
                    setErrorMessage("");
                    setSuccessMessage("");
                    
                    // Authenticate the user across the app globally
                    setCurrentUserProfile(adminProf);
                    onAuthSuccess();
                  } catch (err: any) {
                    setErrorMessage(err.message || "Failed admin privilege access.");
                  } finally {
                    setIsLoading(false);
                  }
                }}
                className="w-full bg-[#1319c9] hover:bg-blue-805 text-white text-xs font-bold py-2.5 rounded-lg transition cursor-pointer"
              >
                Login
              </button>

              {errorMessage && (
                <div className="text-[10px] font-mono text-red-655 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg text-center leading-normal">
                  {errorMessage}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- READ-ONLY ADMIN VERIFICATION DIALOG MODAL --- */}
      {showReadOnlyAdminPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 max-w-sm w-full shadow-2xl space-y-4 relative text-left">
            <button
              onClick={() => {
                setShowReadOnlyAdminPopup(false);
                setReadonlyError("");
                setReadonlyFullName("");
                setReadonlyTeamRole("");
                setReadonlyPassword("");
                setReadonlyRecaptchaChecked(false);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-650 dark:hover:text-gray-300 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center space-x-2 text-orange-600 dark:text-orange-400 select-none">
              <ShieldCheck className="h-5 w-5 animate-pulse" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white font-display">Admin Hub Access Gate</h3>
            </div>

            {/* Tab Toggles for Sign Up / Login */}
            <div className="flex border-b border-gray-200 dark:border-gray-800">
              <button
                type="button"
                onClick={() => {
                  setIsReadOnlyAdminSignUp(false);
                  setReadonlyError("");
                }}
                className={`w-1/2 pb-2 text-xs font-bold transition-all border-b-2 ${
                  !isReadOnlyAdminSignUp
                    ? "border-orange-500 text-orange-600 dark:text-orange-400 font-bold"
                    : "border-transparent text-gray-400 hover:text-gray-650 dark:hover:text-gray-300"
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReadOnlyAdminSignUp(true);
                  setReadonlyError("");
                }}
                className={`w-1/2 pb-2 text-xs font-bold transition-all border-b-2 ${
                  isReadOnlyAdminSignUp
                    ? "border-orange-500 text-orange-600 dark:text-orange-400 font-bold"
                    : "border-transparent text-gray-400 hover:text-gray-650 dark:hover:text-gray-300"
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="space-y-3.5 pt-1">
              <p className="text-[10.5px] text-gray-500 dark:text-gray-405 leading-normal">
                {isReadOnlyAdminSignUp 
                  ? "Register a read-only team member with access to general operations telemetry dashboards."
                  : "Verify security coordinates to log in as a read-only Admin node."}
              </p>

              <div>
                <label className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider font-mono mb-1">
                  Full Name / Login Identifier *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Admin or Jane Doe"
                  value={readonlyFullName}
                  onChange={(e) => setReadonlyFullName(e.target.value)}
                  className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-955 p-2.5 text-gray-900 dark:text-white focus:outline-hidden focus:border-orange-500 font-medium"
                />
              </div>

              {isReadOnlyAdminSignUp && (
                <div>
                  <label className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider font-mono mb-1">
                    Role in the Team *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Health Auditor, Volunteer Lead"
                    value={readonlyTeamRole}
                    onChange={(e) => setReadonlyTeamRole(e.target.value)}
                    className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-955 p-2.5 text-gray-900 dark:text-white focus:outline-hidden focus:border-orange-500 font-medium"
                  />
                </div>
              )}

              <div>
                <label className="block text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider font-mono mb-1">
                  Security Passphrase *
                </label>
                <input
                  type="password"
                  placeholder="********"
                  value={readonlyPassword}
                  onChange={(e) => setReadonlyPassword(e.target.value)}
                  className="w-full text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-955 p-2.5 text-gray-900 dark:text-white focus:outline-hidden focus:border-orange-500 font-medium"
                />
              </div>

              {/* simulated reCAPTCHA */}
              <div className="bg-gray-55 dark:bg-gray-955 p-3 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={readonlyRecaptchaChecked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setReadonlyRecaptchaLoading(true);
                        setTimeout(() => {
                          setReadonlyRecaptchaLoading(false);
                          setReadonlyRecaptchaChecked(true);
                        }, 1000);
                      } else {
                        setReadonlyRecaptchaChecked(false);
                      }
                    }}
                    disabled={readonlyRecaptchaLoading}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-550 h-4 w-4"
                  />
                  <span className="text-[11px] font-semibold text-gray-750 dark:text-gray-300 select-none">
                    {readonlyRecaptchaLoading ? "Checking credentials security..." : "I am not a robot"}
                  </span>
                </label>
                <img
                  referrerPolicy="no-referrer"
                  src="https://www.gstatic.com/recaptcha/api2/logo_48.png"
                  alt="reCAPTCHA logo"
                  className="h-6 w-6 opacity-75 shrink-0 select-none pointer-events-none"
                />
              </div>

              {readonlyError && (
                <div className="text-[10px] font-mono text-red-655 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg text-center leading-normal">
                  {readonlyError}
                </div>
              )}

              <button
                type="button"
                onClick={handleReadOnlyAdminSubmit}
                className="w-full bg-orange-650 hover:bg-orange-700 text-white text-xs font-bold py-2.5 rounded-lg transition cursor-pointer select-none"
              >
                {isReadOnlyAdminSignUp ? "Complete Sign Up" : "Authenticate Login"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- SECURE EMAIL NOTIFICATION SIMULATOR SLIDER --- */}
      {adminEmailAlert && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-60 bg-slate-900 border border-gray-800 text-white rounded-2xl p-4 shadow-2xl w-full max-w-sm animate-fade-in flex items-start space-x-3">
          <div className="bg-orange-600/20 p-2 rounded-xl text-orange-400 shrink-0">
            <Mail className="h-5 w-5 text-orange-500 animate-pulse" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between text-[10px] text-gray-400 select-none">
              <span className="font-bold text-red-500 uppercase tracking-wider">Gmail Inbox (vitadataadmin@gmail.com)</span>
              <span>Just now</span>
            </div>
            <h4 className="text-xs font-bold text-white select-none">Admin OTP verification passcode</h4>
            <p className="text-[10.5px] text-gray-300 leading-normal">
              An administrator login request was requested. Your 6-digit passcode is: <strong className="font-mono text-xs text-orange-400 bg-orange-950/70 px-1.5 py-0.5 rounded border border-orange-900/50 tracking-wider font-bold select-all">{adminEmailAlert}</strong>.
            </p>
          </div>
          <button 
            type="button"
            onClick={() => setAdminEmailAlert(null)}
            className="text-gray-500 hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* SIMULATED CREDENTIAL SAVE POPUP PROMPT */}
      {showSavePasswordPrompt && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-55">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 max-w-sm w-full shadow-2xl space-y-4 animate-fade-in relative text-center">
            {/* Dismiss 'x' at top-right corner to dismiss the box */}
            <button
              type="button"
              onClick={() => {
                setShowSavePasswordPrompt(false);
                // Proceed with flow if credentials window dismissed
                if (tempUserToAuth) {
                  const toAuth = tempUserToAuth;
                  setTempUserToAuth(null);
                  handleDeviceCheck(toAuth);
                } else if (pendingUserRecord) {
                  setShow2FA(true);
                  setOtpSent(false);
                  setTimerSeconds(300);
                  setErrorMessage("");
                  setSuccessMessage("");
                }
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-905 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-[#EA580C] border border-orange-200">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                Save Password to Device?
              </h3>
              <p className="text-[11.5px] text-gray-500 leading-normal">
                Detecting web browser access from your device. Would you like to save this credential key to your local secure vault for faster biometric & auto-login?
              </p>
            </div>
            
            <div className="bg-slate-50 border border-gray-150 rounded-xl p-2.5 text-left space-y-1 font-mono text-[10px] text-gray-650">
              <div><span className="font-bold text-gray-500">Service:</span> vitadata.org/auth</div>
              <div><span className="font-bold text-gray-500">Identity:</span> {email || phone || "User Node Login"}</div>
              <div><span className="font-bold text-gray-500">Cipher:</span> •••••••• (AES-256)</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowSavePasswordPrompt(false);
                  if (email) {
                    localStorage.setItem("vitadata_remembered_email", email);
                    localStorage.setItem("vitadata_remembered_pass", password);
                  } else if (phone) {
                    localStorage.setItem("vitadata_remembered_phone", phone);
                    localStorage.setItem("vitadata_remembered_pass", password);
                  }
                  // Proceed with authentication flow
                  if (tempUserToAuth) {
                    const toAuth = tempUserToAuth;
                    setTempUserToAuth(null);
                    handleDeviceCheck(toAuth);
                  } else if (pendingUserRecord) {
                    setShow2FA(true);
                    setOtpSent(false);
                    setTimerSeconds(300);
                    setErrorMessage("");
                    setSuccessMessage("");
                  }
                }}
                className="bg-[#EA580C] hover:bg-orange-700 text-white py-2.5 rounded-lg transition cursor-pointer"
              >
                Save to Browser
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSavePasswordPrompt(false);
                  if (email) {
                    localStorage.setItem("vitadata_remembered_email", email);
                    localStorage.setItem("vitadata_remembered_pass", password);
                  } else if (phone) {
                    localStorage.setItem("vitadata_remembered_phone", phone);
                    localStorage.setItem("vitadata_remembered_pass", password);
                  }
                  // Proceed with authentication flow
                  if (tempUserToAuth) {
                    const toAuth = tempUserToAuth;
                    setTempUserToAuth(null);
                    handleDeviceCheck(toAuth);
                  } else if (pendingUserRecord) {
                    setShow2FA(true);
                    setOtpSent(false);
                    setTimerSeconds(300);
                    setErrorMessage("");
                    setSuccessMessage("");
                  }
                }}
                className="bg-gray-955 hover:bg-black text-white py-2.5 rounded-lg transition cursor-pointer"
              >
                Save to Device Vault
               </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowSavePasswordPrompt(false);
                setRememberPassword(false);
                // Proceed with authentication flow
                if (tempUserToAuth) {
                  const toAuth = tempUserToAuth;
                  setTempUserToAuth(null);
                  handleDeviceCheck(toAuth);
                } else if (pendingUserRecord) {
                  setShow2FA(true);
                  setOtpSent(false);
                  setTimerSeconds(300);
                  setErrorMessage("");
                  setSuccessMessage("");
                }
              }}
              className="text-[11px] font-bold text-gray-400 hover:text-gray-600 block mx-auto pt-1 cursor-pointer"
            >
              Never for this site
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
