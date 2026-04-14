import { useEffect, useState } from "react";
import MembershipForm from "./components/form/MembershipForm";
import FormClosed from "./components/layout/FormClosed";
import Footer from "./components/layout/Footer";
import Header from "./components/layout/Header";
import ScrollToTopButton from "./components/layout/ScrollToTopButton";

function isFormOpen(): boolean {
  const openFrom  = import.meta.env.VITE_FORM_OPEN_FROM  as string | undefined;
  const openUntil = import.meta.env.VITE_FORM_OPEN_UNTIL as string | undefined;

  if (openFrom && openUntil) {
    const now   = Date.now();
    const from  = new Date(openFrom).getTime();
    const until = new Date(openUntil).getTime();
    return now >= from && now <= until;
  }

  return import.meta.env.VITE_FORM_OPEN === "true";
}

function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const formOpen = isFormOpen();

  useEffect(() => {
    document.body.classList.toggle("no-scroll", isMenuOpen);
    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, [isMenuOpen]);

  return (
    <div className="bg">
      <Header
        isMenuOpen={isMenuOpen}
        onOpenMenu={() => setIsMenuOpen(true)}
        onCloseMenu={() => setIsMenuOpen(false)}
      />

      <main className="page">
        {formOpen ? <MembershipForm /> : <FormClosed />}
      </main>

      <Footer />
      <ScrollToTopButton />
    </div>
  );
}

export default App;
