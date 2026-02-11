import React, { useState } from 'react';
import axios from 'axios';

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post('http://127.0.0.1:8000/login/', { username: username, password: password });
      if (res.data.status === 'success') onLogin(res.data.role, res.data.username);
    } catch (err) { setError("❌ Invalid Username or Password"); }
    setLoading(false);
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="login-header"><div className="brand-icon">⚡</div><h1>PDF Pro</h1><p>Secure Document Management</p></div>
        <form onSubmit={handleSubmit}>
          <div className="input-group"><label>Username</label><input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" autoFocus /></div>
          <div className="input-group"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
          {error && <div className="error-banner">{error}</div>}
          <button type="submit" className="login-btn" disabled={loading}>{loading ? "Verifying..." : "Sign In"}</button>
        </form>
        <div className="login-footer"><div className="divider"><span>OR</span></div><button className="guest-btn" onClick={() => onLogin('user', 'Guest')}>Continue as Guest</button><p className="admin-hint">(Admin Demo: <strong>admin</strong> / <strong>password</strong>)</p></div>
      </div>
      <style>{`
        .login-wrapper { display: flex; justify-content: center; align-items: center; height: 100vh; background: linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%); font-family: 'Segoe UI', sans-serif; }
        .login-card { background: white; padding: 40px; width: 100%; max-width: 400px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05); text-align: center; border: 1px solid #FFFFFF; }
        .login-header { margin-bottom: 30px; }
        .brand-icon { font-size: 40px; margin-bottom: 10px; display: inline-block; background: #EFF6FF; width: 70px; height: 70px; line-height: 70px; border-radius: 50%; box-shadow: 0 2px 5px rgba(37, 99, 235, 0.1); }
        .login-header h1 { margin: 0; color: #1E293B; font-size: 24px; font-weight: 700; }
        .login-header p { margin: 5px 0 0; color: #64748B; font-size: 14px; }
        .input-group { text-align: left; margin-bottom: 20px; }
        .input-group label { display: block; margin-bottom: 6px; color: #334155; font-weight: 600; font-size: 13px; }
        .input-group input { width: 100%; padding: 12px; border: 2px solid #E2E8F0; border-radius: 8px; font-size: 14px; transition: all 0.2s; box-sizing: border-box; }
        .input-group input:focus { border-color: #3B82F6; background: #EFF6FF; outline: none; }
        .login-btn { width: 100%; padding: 12px; background: linear-gradient(to right, #2563EB, #1D4ED8); color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; transition: transform 0.1s, box-shadow 0.2s; }
        .login-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3); }
        .login-footer { margin-top: 25px; }
        .divider { position: relative; text-align: center; margin-bottom: 20px; }
        .divider:before { content: ""; position: absolute; left: 0; top: 50%; width: 100%; height: 1px; background: #E2E8F0; z-index: 0; }
        .divider span { position: relative; background: white; padding: 0 10px; color: #94A3B8; font-size: 12px; z-index: 1; }
        .guest-btn { background: none; border: 1px solid #CBD5E1; padding: 10px 20px; border-radius: 6px; color: #475569; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; }
        .guest-btn:hover { background: #F8FAFC; border-color: #94A3B8; color: #0F172A; }
        .error-banner { background: #FEF2F2; color: #EF4444; padding: 10px; border-radius: 6px; font-size: 13px; margin-bottom: 15px; border: 1px solid #FCA5A5; }
        .admin-hint { margin-top: 20px; font-size: 11px; color: #94A3B8; }
      `}</style>
    </div>
  );
}
export default Login;