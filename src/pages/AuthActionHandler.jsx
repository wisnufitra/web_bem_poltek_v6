// src/pages/AuthActionHandler.jsx
// Halaman tujuan tautan di email Firebase (verifikasi email, atur ulang password, pemulihan/penggantian email).
// Aktif bila "Customize action URL" di Firebase Console > Authentication > Templates diarahkan ke https://<situs>/auth/action;
// bila tidak, tautan memakai halaman bawaan Firebase dan halaman ini tidak dipakai.
import React, { useEffect, useRef, useState } from "react";
import { validatePassword } from '../utils/passwordPolicy';
import { useLocation, Link } from "react-router-dom";
import {
  applyActionCode,
  checkActionCode,
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
import LoadingSpinner from "../components/LoadingSpinner";
import { maskEmail } from "../utils/emailVerification";

const codeOf = (e) => (e && e.code) || "";

// Pesan untuk tautan yang tidak bisa dipakai. Penting: tautan satu-kali sering "terpakai" lebih dulu oleh penyaring/pemindai email
// (antivirus, kotak masuk kampus), sehingga pengguna melihat error padahal akunnya sudah terverifikasi.
const failureMessage = (mode, error) => {
  const code = codeOf(error);
  if (code === "auth/network-request-failed") return "Koneksi internet terputus. Periksa jaringan Anda lalu muat ulang halaman ini.";
  if (code === "auth/user-disabled") return "Akun ini dinonaktifkan. Hubungi admin BEM.";
  if (code === "auth/user-not-found") return "Akun untuk tautan ini tidak ditemukan. Mungkin sudah dihapus.";
  if (code === "auth/weak-password") return "Password terlalu lemah. Gunakan minimal 8 karakter berisi huruf dan angka.";
  if (code === "auth/expired-action-code") return "Tautan ini sudah kedaluwarsa. Minta tautan baru.";
  if (mode === "verifyEmail") {
    return "Tautan ini sudah dipakai atau kedaluwarsa. Bila Anda sudah pernah mengkliknya, akun Anda mungkin sudah terverifikasi: coba masuk. Bila belum, masuk lalu tekan \"Kirim ulang email verifikasi\".";
  }
  if (mode === "resetPassword") return "Tautan atur ulang password ini sudah dipakai atau kedaluwarsa. Minta tautan baru lewat \"Lupa password\".";
  return "Tautan tidak valid, sudah dipakai, atau kedaluwarsa. Silakan minta tautan baru.";
};

const AuthActionHandler = () => {
  const location = useLocation();
  const [status, setStatus] = useState("loading"); // loading, success, error, awaiting_password
  const [mode, setMode] = useState("");
  const [message, setMessage] = useState("Memproses permintaan Anda...");
  const [accountEmail, setAccountEmail] = useState("");
  const [actionCode, setActionCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const handled = useRef("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const m = params.get("mode") || "";
    const oobCode = params.get("oobCode");
    setMode(m);

    if (!oobCode) {
      setStatus("error");
      setMessage("Tautan tidak lengkap. Buka tautan langsung dari email Anda, atau minta tautan baru.");
      return;
    }
    // satu kode hanya diproses sekali (kode kedua pasti "sudah dipakai")
    if (handled.current === oobCode) return;
    handled.current = oobCode;
    setActionCode(oobCode);

    const handleAction = async () => {
      try {
        switch (m) {
          case "verifyEmail": {
            let email = "";
            try { email = (await checkActionCode(auth, oobCode)).data.email || ""; } catch (e) { /* cukup applyActionCode di bawah */ }
            await applyActionCode(auth, oobCode);
            setAccountEmail(email);
            setStatus("success");
            setMessage("Email Anda berhasil diverifikasi. Sekarang Anda bisa masuk ke akun Anda.");
            break;
          }
          case "verifyAndChangeEmail": {
            await applyActionCode(auth, oobCode);
            setStatus("success");
            setMessage("Alamat email akun Anda berhasil diperbarui dan sudah terverifikasi. Masuk dengan alamat email yang baru.");
            break;
          }
          case "recoverEmail": {
            const info = await checkActionCode(auth, oobCode);
            await applyActionCode(auth, oobCode);
            setAccountEmail((info.data && info.data.email) || "");
            setStatus("success");
            setMessage("Alamat email akun Anda dikembalikan seperti semula. Disarankan mengatur ulang password bila Anda tidak merasa mengubah email.");
            break;
          }
          case "resetPassword": {
            const email = await verifyPasswordResetCode(auth, oobCode);
            setAccountEmail(email || "");
            setStatus("awaiting_password");
            setMessage("Buat password baru untuk akun Anda.");
            break;
          }
          default:
            setStatus("error");
            setMessage("Jenis tautan tidak dikenali.");
        }
      } catch (error) {
        setStatus("error");
        setMessage(failureMessage(m, error));
        console.error("Error saat memproses tautan:", codeOf(error));
      }
    };

    handleAction();
  }, [location]);

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setFormError("");
    if (newPassword !== confirmNewPassword) return setFormError("Password dan konfirmasi password tidak cocok.");
    const pwError = validatePassword(newPassword);
    if (pwError) return setFormError(pwError);

    setSaving(true);
    try {
      await confirmPasswordReset(auth, actionCode, newPassword);
      setStatus("success");
      setMessage("Password Anda berhasil diubah. Silakan masuk dengan password baru Anda.");
    } catch (error) {
      console.error("Error saat reset password:", codeOf(error));
      if (codeOf(error) === "auth/weak-password") setFormError(failureMessage(mode, error));
      else { setStatus("error"); setMessage(failureMessage("resetPassword", error)); }
    } finally {
      setSaving(false);
    }
  };

  // --- Styles ---
  const pageStyle = { display: "flex", alignItems: "center", justifyContent: "center", minHeight: "calc(100vh - 150px)", backgroundColor: "#f4f6fb", padding: "20px" };
  const cardStyle = { backgroundColor: "#fff", padding: "40px 30px", borderRadius: "16px", boxShadow: "0 8px 20px rgba(0,0,0,0.08)", maxWidth: "440px", width: "100%", textAlign: "center" };
  const titleStyle = { color: "#00092f", marginTop: "10px", marginBottom: "10px", fontSize: "22px", fontWeight: "600" };
  const msgStyle = { color: "#555", fontSize: "15px", lineHeight: "1.6", marginBottom: "20px" };
  const inputStyle = { width: "100%", padding: "12px", marginTop: "6px", marginBottom: "14px", borderRadius: "8px", border: "1px solid #ccc", boxSizing: "border-box", fontSize: "15px" };
  const labelStyle = { display: "block", textAlign: "left", fontSize: "13px", fontWeight: 600, color: "#334155" };
  const buttonStyle = { width: "100%", padding: "12px", marginTop: "10px", backgroundColor: "#00092f", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "bold", fontSize: "16px", textDecoration: "none", display: "inline-block", boxSizing: "border-box" };
  const secondaryStyle = { ...buttonStyle, backgroundColor: "#fff", color: "#00092f", border: "1px solid #cbd5e1", fontSize: "15px" };

  if (status === "loading") return <LoadingSpinner />;

  if (status === "awaiting_password") {
    return (
      <div style={pageStyle}>
        <div style={cardStyle} data-testid="action-reset">
          <div style={{ fontSize: "48px", marginBottom: "10px" }} aria-hidden="true">🔑</div>
          <h1 style={titleStyle}>Atur Ulang Password</h1>
          <p style={msgStyle}>{message}{accountEmail && <><br />Akun: <strong>{maskEmail(accountEmail)}</strong></>}</p>
          <form onSubmit={handleResetPassword} noValidate>
            <label htmlFor="new-password" style={labelStyle}>Password baru</label>
            <input id="new-password" name="new-password" maxLength={128} type={showPassword ? "text" : "password"} autoComplete="new-password"
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} style={inputStyle} required />
            <label htmlFor="confirm-new-password" style={labelStyle}>Ulangi password baru</label>
            <input id="confirm-new-password" name="confirm-new-password" maxLength={128} type={showPassword ? "text" : "password"} autoComplete="new-password"
              value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} style={inputStyle} required />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", marginBottom: 6, textAlign: "left" }}>
              <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} style={{ width: "auto", margin: 0 }} /> Tampilkan password
            </label>
            <p style={{ margin: "4px 0 10px", fontSize: 12, color: "#64748b", textAlign: "left" }}>Minimal 8 karakter, mengandung huruf dan angka.</p>
            {formError && <div role="alert" style={{ color: "#b91c1c", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 12px", fontSize: 14, textAlign: "left", marginBottom: 8 }}>{formError}</div>}
            <button type="submit" style={{ ...buttonStyle, opacity: saving ? 0.7 : 1 }} disabled={saving}>{saving ? "Menyimpan…" : "Simpan Password Baru"}</button>
          </form>
        </div>
      </div>
    );
  }

  const ok = status === "success";
  return (
    <div style={pageStyle}>
      <div style={cardStyle} data-testid={ok ? "action-success" : "action-error"}>
        <div style={{ fontSize: "52px", marginBottom: "10px" }} aria-hidden="true">{ok ? "✅" : "⚠️"}</div>
        <h1 style={titleStyle}>{ok ? "Berhasil" : "Tautan tidak bisa dipakai"}</h1>
        <p style={msgStyle} role={ok ? "status" : "alert"}>{message}{ok && accountEmail && mode === "verifyEmail" && <><br />Akun: <strong>{maskEmail(accountEmail)}</strong></>}</p>
        <Link to={ok && mode === "verifyEmail" ? "/login?verified=1" : "/login"} style={buttonStyle}>{ok ? "Lanjut ke halaman masuk" : "Ke halaman masuk"}</Link>
        {!ok && mode === "resetPassword" && <Link to="/forgot-password" style={secondaryStyle}>Minta tautan baru</Link>}
        {!ok && mode !== "resetPassword" && <Link to="/register" style={secondaryStyle}>Kembali ke pendaftaran</Link>}
      </div>
    </div>
  );
};

export default AuthActionHandler;
