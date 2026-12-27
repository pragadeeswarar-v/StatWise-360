import React from "react";
import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  message?: string;
  size?: number;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = "Loading analytics...",
  size = 32,
}) => {
  return (
    <div className="loading-state">
      <Loader2 className="spinner-icon" size={size} />
      <p className="loading-text">{message}</p>
    </div>
  );
};
