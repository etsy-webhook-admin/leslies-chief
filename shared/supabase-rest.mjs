import { getEnvValue } from "./runtime-env.mjs";

function getSupabaseUrl() {
  return getEnvValue("SUPABASE_URL");
}

function getServiceRoleKey() {
  return getEnvValue("SUPABASE_SERVICE_ROLE_KEY");
}

export function hasSupabaseServerConfig() {
  return Boolean(getSupabaseUrl() && getServiceRoleKey());
}

function buildHeaders() {
  const serviceRoleKey = getServiceRoleKey();

  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json"
  };
}

export async function selectRows(table, query = "") {
  const response = await fetch(`${getSupabaseUrl()}/rest/v1/${table}${query}`, {
    headers: buildHeaders()
  });

  if (!response.ok) {
    throw new Error(`Supabase select failed for ${table}: ${response.status}`);
  }

  return response.json();
}

export async function insertRow(table, payload) {
  const response = await fetch(`${getSupabaseUrl()}/rest/v1/${table}`, {
    method: "POST",
    headers: {
      ...buildHeaders(),
      Prefer: "return=representation"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Supabase insert failed for ${table}: ${response.status}`);
  }

  return response.json();
}

export async function updateRows(table, filterQuery, payload) {
  const response = await fetch(`${getSupabaseUrl()}/rest/v1/${table}${filterQuery}`, {
    method: "PATCH",
    headers: {
      ...buildHeaders(),
      Prefer: "return=representation"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Supabase update failed for ${table}: ${response.status}`);
  }

  return response.json();
}
