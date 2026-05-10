/**
 * ShokherSrity — Cloudflare Worker: R2 Media API
 *
 * Env bindings required (set in Cloudflare dashboard → Worker → Settings → Variables):
 *
 *   BUCKET            R2 bucket binding (name it "BUCKET" when adding the R2 binding)
 *   R2_ACCOUNT_ID     Cloudflare Account ID (found in dashboard URL / right sidebar)
 *   R2_BUCKET_NAME    R2 bucket name (must match the bucket attached to BUCKET binding)
 *   R2_ACCESS_KEY_ID  R2 API token → Access Key ID  (create under R2 → Manage API Tokens)
 *   R2_SECRET_KEY     R2 API token → Secret Access Key
 *   R2_PUBLIC_BASE    Public base URL for the bucket, e.g. https://pub-XXXX.r2.dev
 *                     (enable public access on the R2 bucket first)
 *   FIREBASE_API_KEY  Your Firebase Web API key (used to verify admin ID tokens)
 *   TARGET_ADMIN_UID  The UID of your Firebase admin user (same as in admin.js)
 *   ADMIN_SECRET      Optional fallback: a strong shared secret string.
 *                     If set, requests with Authorization: Bearer <ADMIN_SECRET>
 *                     are accepted without a Firebase token check.
 *
 * Routes:
 *   OPTIONS *            → CORS preflight
 *   POST    /presign     → { presignedUrl, publicUrl, key }
 *                          Client uploads directly to R2 via the presigned PUT URL.
 *                          NOTE: Requires CORS configured on the R2 bucket's S3 endpoint.
 *                          Use /upload instead if you want to avoid R2 CORS setup.
 *   PUT     /upload      → { publicUrl, key }
 *                          Proxy upload: browser sends file to this Worker, Worker
 *                          streams it to R2. No R2 CORS config required.
 *   DELETE  /delete      → { success: true, key }
 *                          Deletes a single object from R2 by its key.
 *
 * Recommended flow for the admin panel:
 *   1. Admin logs into Firebase Auth → gets ID token
 *   2. Admin panel sends file to   PUT /upload  with Authorization: Bearer <idToken>
 *   3. Worker verifies token via Firebase identitytoolkit, checks UID
 *   4. Worker streams file to R2, returns { publicUrl, key }
 *   5. Admin panel saves publicUrl + key to Firebase RTDB
 *   6. On delete: admin panel sends DELETE /delete { key } → Worker deletes from R2
 */

/* ── CORS ──────────────────────────────────────────────────────────────── */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

/* ── MAIN HANDLER ───────────────────────────────────────────────────────── */
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url  = new URL(request.url);
    const path = url.pathname;

    try {
      await verifyAuth(request, env);

      if (path === "/presign" && request.method === "POST") {
        return handlePresign(request, env);
      }
      if (path === "/upload" && request.method === "PUT") {
        return handleUpload(request, env);
      }
      if (path === "/delete" && request.method === "DELETE") {
        return handleDelete(request, env);
      }

      return jsonResp({ error: "Not found" }, 404);
    } catch (err) {
      const status  = err.status || 500;
      const message = err.message || "Internal error";
      console.error("[worker] Error:", message, err.stack || "");
      return jsonResp({ error: message }, status);
    }
  },
};

/* ── AUTH ───────────────────────────────────────────────────────────────── */
async function verifyAuth(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw { status: 401, message: "Missing Bearer token" };
  }
  const token = authHeader.slice(7).trim();
  if (!token) throw { status: 401, message: "Empty token" };

  /* Fallback: accept ADMIN_SECRET directly */
  if (env.ADMIN_SECRET && token === env.ADMIN_SECRET) return;

  /* Primary: verify Firebase ID token */
  if (!env.FIREBASE_API_KEY) {
    throw { status: 500, message: "FIREBASE_API_KEY env var not set" };
  }

  const verifyRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }
  );

  if (!verifyRes.ok) {
    throw { status: 401, message: "Invalid Firebase ID token" };
  }

  const verifyData = await verifyRes.json();
  const user = verifyData.users?.[0];
  if (!user) throw { status: 401, message: "Token user not found" };

  if (env.TARGET_ADMIN_UID && user.localId !== env.TARGET_ADMIN_UID) {
    throw { status: 403, message: "UID does not match TARGET_ADMIN_UID" };
  }
}

/* ── POST /presign ──────────────────────────────────────────────────────── */
async function handlePresign(request, env) {
  const body = await request.json().catch(() => ({}));
  const { key, contentType } = body;

  if (!key)         return jsonResp({ error: "key is required" }, 400);
  if (!contentType) return jsonResp({ error: "contentType is required" }, 400);

  const presignedUrl = await generatePresignedUrl(env, key, contentType, 600);
  const publicUrl    = buildPublicUrl(env, key);

  return jsonResp({ presignedUrl, publicUrl, key });
}

/* ── PUT /upload ────────────────────────────────────────────────────────── */
async function handleUpload(request, env) {
  const contentType = request.headers.get("Content-Type") || "";
  let key, fileBody, fileContentType;

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file     = formData.get("file");
    if (!file) return jsonResp({ error: "file field required" }, 400);

    key             = formData.get("key") || `uploads/${Date.now()}`;
    fileBody        = file.stream ? file.stream() : file;
    fileContentType = formData.get("contentType") || file.type || "application/octet-stream";
  } else {
    /* Raw body upload — key comes from X-File-Key header */
    key             = request.headers.get("X-File-Key") || `uploads/${Date.now()}`;
    fileBody        = request.body;
    fileContentType = contentType || "application/octet-stream";
  }

  await env.BUCKET.put(key, fileBody, {
    httpMetadata: { contentType: fileContentType },
  });

  const publicUrl = buildPublicUrl(env, key);
  return jsonResp({ publicUrl, key });
}

/* ── DELETE /delete ─────────────────────────────────────────────────────── */
async function handleDelete(request, env) {
  const body = await request.json().catch(() => ({}));
  const { key } = body;

  if (!key) return jsonResp({ error: "key is required" }, 400);

  await env.BUCKET.delete(key);
  return jsonResp({ success: true, key });
}

/* ── HELPERS ────────────────────────────────────────────────────────────── */
function buildPublicUrl(env, key) {
  const base = (env.R2_PUBLIC_BASE || "").replace(/\/$/, "");
  return `${base}/${key}`;
}

function jsonResp(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

/* ── AWS SIGNATURE V4 — PRESIGNED PUT URL ──────────────────────────────── */
async function generatePresignedUrl(env, key, contentType, expiresIn) {
  const accountId  = env.R2_ACCOUNT_ID;
  const bucketName = env.R2_BUCKET_NAME;
  const accessKey  = env.R2_ACCESS_KEY_ID;
  const secretKey  = env.R2_SECRET_KEY;
  const region     = "auto";
  const service    = "s3";
  const host       = `${accountId}.r2.cloudflarestorage.com`;

  const now       = new Date();
  const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, "");
  const amzDate   = now.toISOString().replace(/[:-]/g, "").slice(0, 15) + "Z";

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const credential      = `${accessKey}/${credentialScope}`;

  const queryParams = new URLSearchParams([
    ["X-Amz-Algorithm",      "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential",     credential],
    ["X-Amz-Date",           amzDate],
    ["X-Amz-Expires",        String(expiresIn)],
    ["X-Amz-SignedHeaders",  "host"],
    ["X-Amz-Content-SHA256", "UNSIGNED-PAYLOAD"],
  ]);

  const canonicalUri     = `/${bucketName}/${encodeURIComponent(key).replace(/%2F/g, "/")}`;
  const canonicalQS      = queryParams.toString();
  const canonicalHdrs    = `host:${host}\n`;
  const signedHdrs       = "host";
  const payloadHash      = "UNSIGNED-PAYLOAD";

  const canonicalRequest = [
    "PUT", canonicalUri, canonicalQS, canonicalHdrs, signedHdrs, payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256hex(canonicalRequest),
  ].join("\n");

  const signingKey = await deriveSigningKey(secretKey, dateStamp, region, service);
  const signature  = await hmacHex(signingKey, stringToSign);

  return `https://${host}/${bucketName}/${key}?${canonicalQS}&X-Amz-Signature=${signature}`;
}

async function sha256hex(msg) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(key, msg) {
  const rawKey = typeof key === "string" ? new TextEncoder().encode(key) : key;
  const cryptoKey = await crypto.subtle.importKey(
    "raw", rawKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(msg)));
}

async function hmacHex(key, msg) {
  const buf = await hmac(key, msg);
  return Array.from(buf).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function deriveSigningKey(secret, date, region, service) {
  const kDate    = await hmac("AWS4" + secret, date);
  const kRegion  = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  return hmac(kService, "aws4_request");
}
