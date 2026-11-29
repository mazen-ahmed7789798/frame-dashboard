# Deploy Frame Admin Preview to Vercel

This version is standalone. It does not include database access, user authentication, or connections to the original Frame project. Dashboard tables and metrics are illustrative sample data.

## 1. Import the project

Import the project folder into Vercel. The static frontend is served from the root, and Vercel detects the serverless endpoint at `api/agent.js`.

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

## 3. Protect the AI endpoint

Enable **Vercel Deployment Protection** for the deployment before using a paid provider key. Keep production access restricted to the intended users. Otherwise, anyone who can reach `/api/agent` may consume the provider quota.

## Local development

Use `vercel dev` to run the Vercel function locally with environment variables available to the Vercel CLI. To run the static preview without an AI provider, set `AI_BACKEND` to `"demo"` in `js/config.js` and run:

```powershell
python -m http.server 8000
```
