


# Makerspace Agent Login Reference

## Purpose

This document contains the official development and demo credentials for the Makerspace platform.

All AI agents must read this file before browser testing.

---

## Rules

1. Never guess credentials.
2. Never create alternative accounts.
3. Never perform password discovery.
4. Never reset passwords.
5. Never register new users.
6. Always use the credentials listed in this document.
7. If login fails, stop immediately and report the issue.
8. Do not attempt alternative credentials.

---

## Admin Account

Email:
admin@makerspace.io

Password:
demo1234

Role:
Admin

Default Landing Page:
/dashboard

---

## User Account

Email:
user@makerspace.io

Password:
demo1234

Role:
User

Default Landing Page:
/user-dashboard

---

## Super Admin Account

Email:
superadmin@makerspace.io

Password:
demo1234

Role:
Super Admin

Default Landing Page:
/super-admin

---

## Browser Testing Workflow

Before any browser task:

1. Open docs/AGENT_LOGIN.md
2. Read credentials
3. Use the correct role
4. Login
5. Continue testing

Never attempt credential discovery.

---

## Failure Procedure

If authentication fails:

1. Stop testing immediately.
2. Report the login failure.
3. Do not retry using guessed credentials.
4. Do not create new accounts.
5. Wait for user instructions.
