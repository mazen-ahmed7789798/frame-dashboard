# Deploy Frame Admin Preview to Vercel

This version is standalone. Email sign-in uses Supabase email verification codes, but dashboard tables and metrics remain illustrative sample data and are not connected to the original Frame project.

## 1. Import the project

Import the project folder into Vercel. The static frontend is served from the root, and Vercel detects the serverless endpoints in `api/`.

## 2. Add the AI provider environment variables

In Vercel, open **Project Settings → Environment Variables** and configure one provider.

For Gemini:

```text
LLM_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key
LLM_MODEL=gemini-3.5-flash-lite
```

For Anthropic:

```text
LLM_PROVIDER=anthropic
LLM_API_KEY=your-anthropic-api-key
LLM_MODEL=claude-3-5-sonnet-20241022
```

`LLM_MODEL` is optional. Redeploy the project after adding or changing variables. The API key is read only by the Vercel function; never add it to frontend files or source control.

## 3. Configure Supabase email sign-in

Set these variables in the root `.env` file for local development and in **Project Settings → Environment Variables** on Vercel:

```text
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The publishable key is intentionally sent to the browser. Never use a Supabase `service_role` or secret key here. Enable Supabase **Authentication → Providers → Email** and set the email template to include the one-time code (`{{ .Token }}`), not only the confirmation link. The login screen asks the user to enter that code. In **Authentication → URL Configuration**, set the deployed site URL and allow the local and production dashboard URLs.

The `/api/supabase-config` endpoint exposes only these public client values. Supabase database access is not implemented yet; before adding it, enable Row Level Security and define policies for every exposed table.

After a Supabase session is established, the dashboard requires `user.app_metadata.role === "super_admin"` and calls `GET https://frame-api-python.fastapicloud.dev/admin/me` with `Authorization: Bearer <access_token>`. The dashboard is shown only when both checks pass; denied or failed checks show an access status page. The API should continue enforcing admin privileges on every protected endpoint.

## 4. Protect the AI endpoint

Enable **Vercel Deployment Protection** for the deployment before using a paid provider key. Keep production access restricted to the intended users. Otherwise, anyone who can reach `/api/agent` may consume the provider quota.

## Local development

Use `vercel dev` to run the API functions locally with `.env` variables available. A static server such as Python's `http.server` cannot run the auth configuration endpoint.

```powershell
vercel dev
```
