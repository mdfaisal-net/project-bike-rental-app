import { api, setToken, clearToken } from "./api";
import type { User } from "../types";

export interface AuthResult {
  token: string;
  user: User;
}

export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResult> {
    const { data } = await api.post<AuthResult>("/auth/register", { name, email, password });
    setToken(data.token);
    return data;
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const { data } = await api.post<AuthResult>("/auth/login", { email, password });
    setToken(data.token);
    return data;
  },

  async me(): Promise<User> {
    const { data } = await api.get<User>("/auth/me");
    return data;
  },

  logout(): void {
    clearToken();
  },
};
