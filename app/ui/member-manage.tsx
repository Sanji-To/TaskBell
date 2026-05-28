"use client";

import { addProjectMember, removeProjectMember } from "@/app/lib/project-actions";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function AddMemberForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");

  return (
    <form
      ref={formRef}
      action={async (formData: FormData) => {
        setError("");
        try {
          await addProjectMember(projectId, formData.get("email") as string);
          formRef.current?.reset();
          router.refresh();
        } catch (e: unknown) {
          setError(e instanceof Error ? e.message : "エラーが発生しました");
        }
      }}
      className="flex gap-2"
    >
      <div className="flex-1">
        <input
          type="email"
          name="email"
          placeholder="メールアドレスでユーザーを追加"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500"
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      </div>
      <button
        type="submit"
        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
      >
        追加
      </button>
    </form>
  );
}

export function RemoveMemberButton({
  projectId,
  userId,
  userName,
}: {
  projectId: string;
  userId: string;
  userName: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        if (!confirm(`${userName} をメンバーから削除しますか？`)) return;
        await removeProjectMember(projectId, userId);
        router.refresh();
      }}
      className="text-xs text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
    >
      削除
    </button>
  );
}
