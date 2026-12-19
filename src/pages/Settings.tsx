import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MobileLayout } from "@/components/MobileLayout";
import type { User } from "@/features/auth/session";
import { flush } from "@/features/location/queue";
import { api } from "@/platform/api";

export default function Settings({
  user,
  active,
}: {
  user: User;
  active: boolean;
}) {
  const navigate = useNavigate();
  async function logout() {
    try {
      await flush(user.id, Date.now()).catch(() =>
        toast.warning("Pending readings will retry on your next sign-in."),
      );
      await api("logout");
      window.location.replace("/auth");
    } catch {
      toast.error("Sign out failed. Check your connection and retry.");
    }
  }
  return (
    <MobileLayout className="p-6 space-y-5 safe-top">
      <h1 className="text-2xl font-bold">Account</h1>
      <p className="break-words">
        {user.name}
        <br />
        {user.email}
      </p>
      <p>
        Manage camera and location access in your browser or device settings.
      </p>
      <p>{active && "Check out before signing out."}</p>
      {user.role !== "employee" && (
        <Button onClick={() => navigate("/team")}>Manage employees</Button>
      )}
      <Button onClick={() => navigate("/attendance")}>Return to workday</Button>
      <Button variant="secondary" onClick={() => navigate("/history")}>
        Attendance history
      </Button>
      <Button variant="outline" disabled={active} onClick={logout}>
        Sign out
      </Button>
    </MobileLayout>
  );
}
