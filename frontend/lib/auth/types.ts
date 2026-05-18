export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TECHNICIAN" | "USER";
  phone?: string | null;
  jobTitle?: string | null;
  isActive: boolean;
  notifyInApp?: boolean;
  notifyEmail?: boolean;
  notifyAssignment?: boolean;
  notifySchedule?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};
