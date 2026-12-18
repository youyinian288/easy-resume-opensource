
import { motion } from "framer-motion";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import Link from "@/lib/link";
import { Button } from "@/components/ui/button";
import LanguageSwitch from "@/components/shared/LanguageSwitch";
import { GitHubStars } from "@/components/shared/GitHubStars";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  buttonText: string;
  extraItems?: Array<{
    icon: React.ReactNode;
    label: string;
    component: React.ReactNode;
  }>;
}

export default function MobileMenu({
  isOpen,
  onClose,
  buttonText,
  extraItems = [],
}: MobileMenuProps) {
  const t = useTranslations("home");
  const locale = useLocale();

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="fixed inset-x-0 top-16 z-50 md:hidden"
    >
      <div className="bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t border-b dark:border-border">
        <nav className="mx-auto max-w-[1200px] px-4 py-6 flex flex-col gap-6">
          <div className="flex items-center justify-center gap-8">
            <LanguageSwitch />
            <GitHubStars />
          </div>


          {extraItems && extraItems.length > 0 && (
            <div className="flex flex-col items-center justify-center gap-2">
              {extraItems.map((item, index) => (
                <div key={index}>{item.component}</div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3 px-4">
            <Button
              size="default"
              className="bg-primary hover:opacity-90 text-primary-foreground w-full py-6"
              asChild
            >
              <Link href="/app/dashboard/resumes" onClick={onClose}>
                {buttonText}
              </Link>
            </Button>
          </div>
        </nav>
      </div>
    </motion.div>
  );
}
