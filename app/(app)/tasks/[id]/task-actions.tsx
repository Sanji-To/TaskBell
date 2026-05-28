"use client";

import { updateTaskStatus, deleteTask } from "@/app/lib/actions";
import { useRouter } from "next/navigation";

type Props = {
  taskId: string;
  currentStatus: string;
  canDelete: boolean;
};

export function TaskActions({ taskId, currentStatus, canDelete }: Props) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-2">
      <select
        defaultValue={currentStatus}
        onChange={async (e) => {
          await updateTaskStatus(
            taskId,
            e.target.value as "pending" | "in_progress" | "done",
          );
          router.refresh();
        }}
        className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
      >
        <option value="pending">未対応</option>
        <option value="in_progress">対応中</option>
        <option value="done">完了</option>
      </select>

      {canDelete && (
        <button
          type="button"
          onClick={async () => {
            if (!confirm("このタスクを削除してもよろしいですか？")) return;
            await deleteTask(taskId);
          }}
          className="rounded-lg border border-red-200 px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          削除
        </button>
      )}
    </div>
  );
}
