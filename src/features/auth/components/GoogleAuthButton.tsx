import type { useGoogleAuth } from "@/features/auth/hooks/useGoogleAuth";

interface GoogleAuthButtonProps {
  mode: "login" | "register";
  disabled?: boolean;
  google: ReturnType<typeof useGoogleAuth>;
}

export function GoogleAuthButton(props: GoogleAuthButtonProps) {
  const { google } = props;
  const text =
    props.mode === "register" ? "Đăng ký với Google" : "Đăng nhập bằng Google";

  if (props.mode === "register") {
    const showGoogleClickTarget = !props.disabled && !google.clientIdMissing;
    return (
      <div className="google-button-wrap google-button-wrap--register">
        <button
          type="button"
          className="auth-btn-google google-fallback"
          disabled={!showGoogleClickTarget}
          aria-hidden={showGoogleClickTarget}
          tabIndex={showGoogleClickTarget ? -1 : undefined}
          title={
            google.clientIdMissing
              ? "Google chưa được cấu hình cho bản build này."
              : undefined
          }
        >
          <GoogleMark />
          {text}
        </button>
        {showGoogleClickTarget && (
          <div
            ref={google.containerRef}
            className="google-identity-button google-identity-button--overlay"
          />
        )}
      </div>
    );
  }

  if (props.disabled || google.clientIdMissing) {
    return (
      <button
        type="button"
        className="auth-btn-google google-fallback"
        disabled
        title={
          google.clientIdMissing
            ? "Google chưa được cấu hình cho bản build này."
            : undefined
        }
      >
        <GoogleMark />
        {text}
      </button>
    );
  }

  return (
    <div className={`google-button-wrap google-button-wrap--${props.mode}`}>
      <div ref={google.containerRef} className="google-identity-button" />
      {google.loading && (
        <button
          type="button"
          className="auth-btn-google google-fallback"
          disabled
        >
          <GoogleMark />
          Đang tải Google...
        </button>
      )}
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg className="google-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06z"
      />
    </svg>
  );
}
