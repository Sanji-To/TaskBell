"use client";

import { addComment } from "@/app/lib/actions";
import { useRouter } from "next/navigation";
import { useRef } from "react";

export function CommentForm({ taskId }: { taskId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData: FormData) => {
        const content = formData.get("content") as string;
        await addComment(taskId, content);
        formRef.current?.reset();
        router.refresh();
      }}
      className="flex gap-3"
    >
      <input
        type="text"
        name="content"
        placeholder="コメントを入力..."
        required
        className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500"
      />
      <button
        type="submit"
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
      >
        送信
      </button>
    </form>
  );
}
