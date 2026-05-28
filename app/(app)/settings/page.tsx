import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { userNotificationSettings } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { saveNotificationSettings } from "@/app/lib/notification-actions";

export default async function SettingsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const settings = await db
    .select()
    .from(userNotificationSettings)
    .where(eq(userNotificationSettings.userId, session.user.id))
    .limit(1);

  const current = settings[0];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
        設定
      </h1>

      <form
        action={saveNotificationSettings}
        className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          通知設定
        </h2>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            通知チャネル
          </label>
          <div className="space-y-2">
            {[
              { value: "email", label: "メールのみ" },
              { value: "chat", label: "Google Chatのみ" },
              { value: "both", label: "メールとGoogle Chatの両方" },
              { value: "none", label: "通知なし" },
            ].map(({ value, label }) => (
              <label key={value} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="channel"
                  value={value}
                  defaultChecked={current?.channel === value || (!current && value === "email")}
                  className="text-zinc-900 focus:ring-zinc-900 dark:focus:ring-zinc-400"
                />
                <span className="text-sm text-zinc-700 dark:text-zinc-300">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="chatWebhookUrl"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            Google Chat Webhook URL
          </label>
          <input
            type="text"
            id="chatWebhookUrl"
            name="chatWebhookUrl"
            defaultValue={current?.chatWebhookUrl || ""}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            placeholder="https://chat.googleapis.com/v1/spaces/..."
          />
          <p className="mt-1 text-xs text-zinc-400">
            Google Chat通知を使用する場合に設定してください
          </p>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            保存
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">
          アカウント情報
        </h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">名前</dt>
            <dd className="text-zinc-900 dark:text-white">{session.user.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500 dark:text-zinc-400">メールアドレス</dt>
            <dd className="text-zinc-900 dark:text-white">{session.user.email}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
