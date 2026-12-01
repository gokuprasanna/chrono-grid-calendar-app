import { Toaster } from "@/components/ui/sonner";
import Index from "./pages/Index";

// Single-screen app: no router, so it works under any base path
// (GitHub Pages sub-folder, iOS home screen, a Capacitor shell).
const App = () => (
  <>
    <Toaster position="top-center" />
    <Index />
  </>
);

export default App;
