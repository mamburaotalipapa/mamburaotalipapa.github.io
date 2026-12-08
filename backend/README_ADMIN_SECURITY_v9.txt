ADMIN SECURITY — LOCAL DEVELOPMENT (v9.0)

- Configure ADMIN_PASSWORD only in backend/.env.
- Use a unique password with at least 12 characters.
- Restart the local backend after changing .env.
- The admin password and Firebase service-account JSON must remain private.
- Never commit backend/.env, private keys, customer information, or order data.
- The backend uses server-side admin sessions; do not bypass its login checks.
