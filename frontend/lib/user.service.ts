import { api } from "./api";

export const UserService = {
  login: (email: string, password: string) =>
    api.post("/api/users/login", { email, password }),

  logout: () => api.post("/api/users/logout"),

  createUser: (data: {
    email: string;
    country: string;
    phoneHash: string;
    password: string;
    metadata?: string;
  }) => api.post("/api/users/create", data),

  getAll: (offset = 0, limit = 10) =>
    api.get(`/api/users?offset=${offset}&limit=${limit}`),

  getById: (userId: string) => api.get(`/api/users/id/${userId}`),

  checkLoginStatus: (address: string) =>
    api.get(`/api/users/wallet/${address}/login-status`),

  updateUser: (data: {
    privateKey: string;
    email: string;
    country: string;
    metadata?: string;
  }) => api.put("/api/users", data),

  changePassword: (oldPassword: string, newPassword: string) =>
    api.put("/api/users/change-password", { oldPassword, newPassword }),
};
