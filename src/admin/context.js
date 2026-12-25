import { createContext, use, useEffect } from 'react';

export const AuthContext = createContext(null);
export const ToastContext = createContext(() => {});

/** { status: 'loading' | 'authenticated' | 'anonymous' | 'error', admin, expired, login, logout } */
export const useAuth = () => use(AuthContext);

/** notify(message, { tone: 'success' | 'error' | 'info', action: { label, onClick } }) */
export const useToast = () => use(ToastContext);

/** Browser tab title; admin screens are never listed by search engines. */
export function useTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | Admin`;
    let robots = document.head.querySelector('meta[name="robots"]');
    const added = !robots;
    if (added) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    robots.content = 'noindex';
    return () => {
      document.title = previous;
      if (added) robots.remove();
    };
  }, [title]);
}
