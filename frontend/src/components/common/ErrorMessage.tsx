import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title = "Connection Error",
  message,
  onRetry,
}) => {
  return (
    <div className="error-card">
      <div className="error-header">
        <AlertCircle className="error-icon" size={24} />
        <div>
          <h3>{title}</h3>
          <p>{message}</p>
        </div>
      </div>
      {onRetry && (
        <button className="retry-btn" onClick={onRetry}>
          <RefreshCw size={16} />
          Retry Request
        </button>
      )}
    </div>
  );
};
