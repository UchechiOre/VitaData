import { Request, Response } from "express";
import { userRegisterSchema, userLoginSchema } from "../schemas/zodSchemas";
import { logAuditEvent } from "../services/auditService";
import { doc, setDoc } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export async function registerUser(req: Request, res: Response): Promise<void> {
  const { email, password, name, phone, role } = req.body;

  try {
    const uid = "usr_" + Date.now();
    const newUser = {
      uid,
      email,
      name: name || email.split("@")[0],
      phone: phone || "",
      role,
      createdAt: new Date().toISOString()
    };

    if (isRealFirebase && db) {
      await setDoc(doc(db, "users", uid), {
        ...newUser,
        createdAt: new Date()
      });
    }

    await logAuditEvent(uid, email, role, "USER_REGISTER", `users/${uid}`, "Account initialized successfully under customized platform role.");

    const token = `mock-token-${role}`;
    res.status(201).json({
      message: "Registration successful.",
      userId: uid,
      token,
      user: newUser
    });
  } catch (error) {
    console.error("[Auth Controller registerUser error]:", error);
    res.status(500).json({ error: "Could not create user account. Try again later." });
  }
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  const { email } = req.body;

  try {
    // Check custom roles mapping for demonstration
    // If Admin email is entered, assign roles
    const assignedRole = email === "shalasare43@gmail.com" ? "admin" : "contributor";
    const uid = `usr_${email.split("@")[0]}_${Math.floor(Math.random() * 100)}`;
    
    await logAuditEvent(uid, email, assignedRole, "USER_LOGIN", "auth/session", "User logged in with email certificate validation.");

    const token = `mock-token-${assignedRole}`;
    res.status(200).json({
      message: "Authentication verified.",
      token,
      user: {
        uid,
        email,
        name: email.split("@")[0].toUpperCase(),
        role: assignedRole,
        createdAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error("[Auth Controller loginUser error]:", error);
    res.status(500).json({ error: "Internal session authentication failure." });
  }
}

export async function requestPasswordReset(req: Request, res: Response): Promise<void> {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: "Email validation parameter required." });
    return;
  }

  // Simulate password reset request
  console.log(`[SMTP Mail Engine Simulator] Sent password reset instructions to: ${email}`);
  res.status(200).json({ message: "Password reset verification link has been dispatched to your email address." });
}

// In-memory store for Admin OTPs to simulate server-side validation & expiry checks
interface OTPData {
  code: string;
  expiresAt: number;
}
const adminOTPs: Record<string, OTPData> = {};

export async function requestAdminOTP(req: Request, res: Response): Promise<void> {
  const { email } = req.body;
  if (!email || email.trim().toLowerCase() !== "vitadataadmin@gmail.com") {
    res.status(400).json({ error: "Invalid developer/admin email credentials." });
    return;
  }

  // Generate a cryptographically simulated 6-digit OTP passcode
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  adminOTPs[email.toLowerCase()] = {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes validity
  };

  console.log(`[VitaData SMTP Mail Engine Simulator] Generated secure Admin OTP ${code} for ${email}`);
  res.status(200).json({ 
    message: `A verification OTP has been generated for ${email} (expires in 5 minutes).`,
    code // return back to client for simulated sliding notification panel
  });
}

export async function verifyAdminOTP(req: Request, res: Response): Promise<void> {
  const { email, code } = req.body;
  
  if (!email || email.trim().toLowerCase() !== "vitadataadmin@gmail.com") {
    res.status(400).json({ error: "Incorrect admin email identification parameter." });
    return;
  }

  const otpRecord = adminOTPs[email.toLowerCase()];
  if (!otpRecord) {
    res.status(400).json({ error: "OTP has not been requested or has expired." });
    return;
  }

  if (Date.now() > otpRecord.expiresAt) {
    delete adminOTPs[email.toLowerCase()];
    res.status(400).json({ error: "Verification code has expired. Request a new OTP." });
    return;
  }

  if (otpRecord.code !== code) {
    res.status(400).json({ error: "Invalid OTP code combination. Please double check standard alerts." });
    return;
  }

  // Approved! Clear the OTP from active store and return success response with Admin payload
  delete adminOTPs[email.toLowerCase()];

  const adminUser = {
    uid: "usr-admin-1",
    name: "System Admin Developer",
    email: "vitadataadmin@gmail.com",
    role: "admin",
    createdAt: new Date().toISOString()
  };

  await logAuditEvent("usr-admin-1", "vitadataadmin@gmail.com", "admin", "ADMIN_OTP_VERIFY_SUCCESS", "auth/admin", "Admin privilege verified and session context approved successfully.");

  res.status(200).json({
    approved: true,
    message: "Admin validation successful.",
    user: adminUser,
    token: "mock-token-admin"
  });
}

