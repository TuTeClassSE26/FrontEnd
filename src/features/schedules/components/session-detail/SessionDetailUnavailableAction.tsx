import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Tooltip } from 'antd';
import { UNAVAILABLE_LABEL } from '../../types/sessionDetail.types';

interface SessionDetailUnavailableActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  tooltip?: string;
}

export function SessionDetailUnavailableAction({
  children,
  className,
  tooltip = UNAVAILABLE_LABEL,
  onClick,
  ...props
}: SessionDetailUnavailableActionProps) {
  return (
    <Tooltip title={tooltip}>
      <button
        type="button"
        className={className}
        aria-label={tooltip}
        onClick={(event) => {
          event.preventDefault();
          onClick?.(event);
        }}
        {...props}
      >
        {children}
      </button>
    </Tooltip>
  );
}
