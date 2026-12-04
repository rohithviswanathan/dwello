import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import Alert from "./Alert";

interface ErrorNotification {
  id: number;
  message: string;
}

function getErrorMessage(reason: unknown) {
  if (reason instanceof Error && reason.message) {
    return reason.message;
  }

  if (typeof reason === "string" && reason.trim()) {
    return reason;
  }

  return "An unexpected error occurred. Please try again.";
}

export function ErrorNotificationsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [notifications, setNotifications] = useState<ErrorNotification[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismissError = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }

    setNotifications((current) =>
      current.filter((notification) => notification.id !== id),
    );
  }, []);

  const notifyError = useCallback(
    (message: string) => {
      const id = nextId.current++;
      setNotifications((current) => [
        ...current,
        { id, message: message.trim() || getErrorMessage(null) },
      ]);

      timers.current.set(
        id,
        window.setTimeout(() => dismissError(id), 6000),
      );
    },
    [dismissError],
  );

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const message =
        event.message && event.message !== "Script error."
          ? event.message
          : getErrorMessage(null);
      notifyError(message);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      notifyError(getErrorMessage(event.reason));
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
    };
  }, [notifyError]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
    },
    [],
  );

  return (
    <>
      {children}

      <div
        aria-label="Error notifications"
        role="region"
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-4 top-4 z-[100] mx-auto flex max-w-lg flex-col gap-3 sm:left-auto sm:right-6 sm:mx-0"
      >
        {notifications.map(({ id, message }) => (
          <div key={id} className="pointer-events-auto">
            <Alert
              variant="error"
              title="Something went wrong"
              dismissible
              onClose={() => dismissError(id)}
              className="bg-white shadow-card"
            >
              {message}
            </Alert>
          </div>
        ))}
      </div>
    </>
  );
}
