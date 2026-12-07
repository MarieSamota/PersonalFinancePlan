import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Logo } from "../ui/Logo";
import { ThemeToggle } from "../ui/ThemeToggle";
import { Icon } from "../ui/Icon";

const LINKS = [
  { to: "/", label: "Главная", end: true },
  { to: "/history", label: "История" },
  { to: "/budgets", label: "Бюджеты" },
  { to: "/goals", label: "Цели" },
  { to: "/analytics", label: "Аналитика" },
];

export function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navRef = useRef(null);
  const [fade, setFade] = useState({ left: false, right: false });
  const { pathname } = useLocation();

  useEffect(() => {
    const nav = navRef.current;
    function update() {
      const left = nav.scrollLeft > 1;
      const right = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
      setFade((f) => (f.left === left && f.right === right ? f : { left, right }));
    }
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    nav.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      nav.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    const link = nav.querySelector(".active");
    if (!link) return;
    const offset = link.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    nav.scrollLeft += offset - (nav.clientWidth - link.offsetWidth) / 2;
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function handleClick(e) {
      if (!menuRef.current?.contains(e.target)) setOpen(false);
    }
    function handleKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const letter = user?.email?.[0]?.toUpperCase() ?? "?";

  return (
    <header className="header">
      <Link to="/" className="brand-link" aria-label="Kupiika, на главную">
        <Logo />
      </Link>
      <nav
        ref={navRef}
        className={`nav${fade.left ? " nav-fade-left" : ""}${fade.right ? " nav-fade-right" : ""}`}
        aria-label="Разделы"
      >
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end}>
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="header-right" ref={menuRef}>
        <ThemeToggle />
        <button
          type="button"
          className="avatar"
          aria-haspopup="true"
          aria-expanded={open}
          aria-label="Профиль"
          onClick={() => setOpen((v) => !v)}
        >
          {letter}
        </button>
        {open && (
          <div className="menu">
            <span className="menu-email">{user?.email}</span>
            <button type="button" className="btn btn-secondary" onClick={logout}>
              <Icon name="logout" />
              Выйти
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
