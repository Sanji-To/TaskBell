"use client";

import { useState, useRef, useEffect } from "react";
import { authClient } from "@/app/lib/auth-client";

type User = {
  name: string;
  email: string;
  image?: string | null;
};

export function UserMenu({ user }: { user: User }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full text-sm transition-opacity hover:opacity-80"
      >
        {user.image ? (
          <img
            src={user.image}
            alt=""
            className="h-7 w-7 rounded-full"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">
            {user.name.charAt(0)}
          </span>
        )}
        <span className="hidden md:block text-sm text-zinc-700 dark:text-zinc-300">
          {user.name}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
          <div className="border-b border-zinc-100 px-4 py-2 dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
              {user.name}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => authClient.signOut()}
            className="w-full px-4 py-2 text-left text-sm text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            ログアウト
          </button>
        </div>
      )}
    </div>
  );
}
