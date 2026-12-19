import { useQuery } from "@tanstack/react-query";
import { api } from "@/platform/api";

export type User = {
  id: number;
  email: string;
  name: string;
  role: "employee" | "admin" | "superadmin";
  company: string | null;
};

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: () => api<User | null>("me"),
    retry: false,
    staleTime: 30000,
  });
}
