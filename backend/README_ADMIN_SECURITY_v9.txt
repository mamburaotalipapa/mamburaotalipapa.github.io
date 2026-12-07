ADMIN ACCESS — v9.0

The admin password is configured on the backend only. It is not a customer account
password and is never sent to the browser except as the submitted login attempt.

Local development:
- Add ADMIN_PASSWORD=<your unique password, at least 12 characters> to backend/.env
- Keep backend/.env private and excluded from GitHub.
- Restart the Node.js backend after changing the environment value.

Production:
- Add ADMIN_PASSWORD as a secret/environment variable in the Node.js hosting provider.
- Set NODE_ENV=production and use HTTPS.
- Do not add the password to frontend files, GitHub Pages files, README examples,
  screenshots, or source control.

The login persists for up to 12 hours of inactivity. A successful admin request
refreshes the idle timer. Logging out or restarting the backend invalidates sessions.
Five failed logins from the same IP within the rate-limit window trigger a 15-minute
lockout. If ADMIN_PASSWORD is missing or shorter than 12 characters, admin login is
intentionally disabled and the backend returns a configuration error.
