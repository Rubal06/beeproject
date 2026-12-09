import api from "./api";

export async function login(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data.data;
}

export async function register(name, email, password, role, ownerRegistrationCode) {
  const body = { name, email, password, role };
  if (role === "owner") body.ownerRegistrationCode = ownerRegistrationCode;
  const response = await api.post("/auth/register", body);
  return response.data.data;
}

