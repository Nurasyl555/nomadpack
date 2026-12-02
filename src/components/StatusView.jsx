import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";

export default function StatusView({
  type = "loading",
  title,
  message,
  onRetry,
  action
}) {
  const icons = {
    loading: <Loader2 size={28} className="spin" />,
    error: <AlertTriangle size={28} />,
    empty: <Inbox size={28} />
  };

  return (
    <div className={`status-view status-view--${type}`} role="status">
      <div className="status-view__icon">{icons[type] || icons.loading}</div>
      {title && <h3 className="status-view__title">{title}</h3>}
      {message && <p className="status-view__message">{message}</p>}
      <div className="status-view__actions">
        {onRetry && (
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        )}
        {action}
      </div>
    </div>
  );
}
