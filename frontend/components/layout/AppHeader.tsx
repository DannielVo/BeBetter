"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { ChevronDown, ChevronUp, LogOut, Menu, UserCog, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAppState } from "@/components/providers/AppStateProvider";
import { Modal } from "@/components/ui/Modal";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/scan", label: "AI Scanner" },
  { href: "/vocabulary", label: "Vocabulary" },
  { href: "/review", label: "Review" },
  { href: "/reader", label: "Reader" },
];

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useClerk();
  const { user, openAuthModal, showToast } = useAppState();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    try {
      await signOut({ redirectUrl: "/" });
      setAccountModalOpen(false);
      showToast("Signed out.");
      router.replace("/");
    } catch {
      showToast("Unable to sign out right now. Please try again.", "error");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-border">
        <div className="max-w-[1280px] mx-auto h-[72px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-6">
          <Link
            href="/dashboard"
            aria-label="BeBetter Dashboard"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
          >
            <BrandLogo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex items-center min-h-[44px]
          text-base font-medium whitespace-nowrap shrink-0
          transition-colors duration-150
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-primary rounded-sm
          after:absolute after:bottom-1 after:left-0
          after:w-full after:h-[3px] after:rounded-full
          after:bg-primary after:transition-transform
          after:duration-200 motion-reduce:after:transition-none ${
            active
              ? "text-primary after:scale-x-100"
              : "text-text-secondary hover:text-primary after:scale-x-0 hover:after:scale-x-100"
          }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div ref={dropdownRef} className="relative inline-block shrink-0">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={dropdownOpen}
                  aria-controls="account-menu"
                  className={`inline-flex items-center gap-2 min-h-[44px] pl-2 pr-3 py-1 rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer ${
                    dropdownOpen
                      ? "bg-background-hover border-border-strong"
                      : "bg-surface border-border hover:bg-background-hover"
                  }`}
                >
                  <Image
                    src={user.avatarUrl}
                    alt={`${user.firstName} avatar`}
                    width={32}
                    height={32}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <span className="text-label-md text-text-primary whitespace-nowrap hidden sm:inline">
                    {user.firstName}
                  </span>
                  {dropdownOpen ? (
                    <ChevronUp
                      className="w-[18px] h-[18px] text-text-primary shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronDown
                      className="w-[18px] h-[18px] text-text-secondary shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {dropdownOpen && (
                  <ul
                    role="menu"
                    id="account-menu"
                    className="absolute right-0 mt-2 w-60 bg-surface border border-border rounded-card shadow-lg py-2 z-50"
                  >
                    <li
                      className="px-4 py-2 border-b border-border"
                      role="presentation"
                    >
                      <p className="text-label-lg text-text-primary truncate">
                        {user.name}
                      </p>
                      <p className="text-caption text-text-muted truncate">
                        {user.email}
                      </p>
                    </li>
                    <li role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDropdownOpen(false);
                          setAccountModalOpen(true);
                        }}
                        className="w-full flex items-center gap-3 min-h-[44px] px-4 py-2 text-left text-label-md text-text-primary hover:bg-background-hover focus-visible:bg-background-hover focus-visible:outline-none cursor-pointer transition-colors"
                      >
                        <UserCog
                          className="w-5 h-5 text-text-secondary shrink-0"
                          aria-hidden="true"
                        />
                        <span>Manage Account</span>
                      </button>
                    </li>
                    <li
                      role="separator"
                      className="my-1 border-t border-border"
                    />
                    <li role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="w-full flex items-center gap-3 min-h-[44px] px-4 py-2 text-left text-label-md text-error-text hover:bg-error-background focus-visible:bg-error-background focus-visible:outline-none cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <LogOut
                          className="w-5 h-5 text-error-text shrink-0"
                          aria-hidden="true"
                        />
                        <span>{signingOut ? "Signing Out…" : "Sign Out"}</span>
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-border text-text-primary hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-border bg-surface px-4 py-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center min-h-[44px] px-4 rounded-input transition-colors ${
                    active
                      ? "bg-primary-light text-primary text-label-lg"
                      : "text-text-secondary hover:bg-background-hover hover:text-text-primary text-label-md"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <Modal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title="Account Details"
        maxWidthClass="max-w-[440px]"
      >
        {user && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Image
                src={user.avatarUrl}
                alt={`${user.name} profile photo`}
                width={56}
                height={56}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border border-border shrink-0"
              />
              <div>
                <p className="text-title-lg text-text-primary">{user.name}</p>
                <p className="text-body-md text-text-secondary">{user.email}</p>
              </div>
            </div>
            <p className="text-label-md text-text-secondary bg-background rounded-input p-4 border border-border">
              You are signed in with your Google account. Your saved vocabulary,
              known words, and review history are currently stored locally in
              this browser and are not isolated per account.
            </p>
            <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                disabled={signingOut}
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-error text-on-error text-label-lg hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {signingOut ? "Signing Out…" : "Sign Out"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
