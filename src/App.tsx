import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Team from "./features/team/Team";
import Index from "./pages/Index";
import Onboarding from "./pages/Onboarding";
import Auth from "./pages/Auth";
import AttendanceRoutes from "./features/attendance/Routes";
import { useSession } from "./features/auth/session";

function AppRoutes() {
  const session = useSession();
  if (session.isPending)
    return <p className="p-8 text-center">Opening Attendify…</p>;
  if (session.isError)
    return (
      <div className="p-8 text-center">
        <p>Cannot reach the attendance service.</p>
        <button onClick={() => session.refetch()}>Retry</button>
      </div>
    );
  const user = session.data;
  if (!user)
    return (
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="*" element={<Navigate replace to="/auth" />} />
      </Routes>
    );
  return (
    <AttendanceRoutes key={user.id} user={user}>
      {user.role !== "employee" && (
        <Route path="/team" element={<Team owner={user.id} />} />
      )}
    </AttendanceRoutes>
  );
}

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-center" />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
