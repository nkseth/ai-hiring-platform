const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"

export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const res = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      ...options.headers,
      "Content-Type": "application/json",
    },
    credentials: "include",
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.error || `API error: ${res.status}`)
  }

  return res
}

// Client-side auth functions
export const loginUser = async (credentials: {
  email: string
  password: string
}) => {
  const res = await fetchWithAuth("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
  return res.json()
}

export const registerUser = async (userData: any) => {
  const res = await fetchWithAuth("/auth/create-user", {
    method: "POST",
    body: JSON.stringify(userData),
  })
  return res.json()
}

export const forgotPassword = async (email: string) => {
  const res = await fetchWithAuth("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  })
  return res.json()
}

export const resetPassword = async (token: string, newPassword: string) => {
  const res = await fetchWithAuth("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
  })
  return res.json()
}