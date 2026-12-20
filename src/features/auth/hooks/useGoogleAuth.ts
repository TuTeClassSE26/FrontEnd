import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { googleLogin } from "@/features/auth/api/auth.api";
import { loadGoogleIdentity } from "@/features/auth/services/googleIdentityService";
import type { RegistrationRole } from "@/features/auth/types/auth.types";
import { getApiErrorMessage } from "@/services/api/getApiErrorMessage";
import { ROUTES } from "@/shared/constants/routes";

interface GoogleAuthOptions {
  mode: "login" | "register";
  role: RegistrationRole;
  disabled?: boolean;
  onError(message: string): void;
}

export function useGoogleAuth({
  mode,
  role,
  disabled,
  onError,
}: GoogleAuthOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef(role);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  roleRef.current = role;

  useEffect(() => {
    if (disabled || !clientId) {
      setLoading(false);
      return;
    }
    let active = true;
    void loadGoogleIdentity()
      .then((api) => {
        if (!active || !containerRef.current) return;
        api.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            if (!credential) {
              onError("Google không trả về ID token hợp lệ.");
              return;
            }
            queryClient.clear();
            void googleLogin(credential, roleRef.current)
              .then((result) => {
                const home: Record<string, string> = {
                  Teacher: ROUTES.teacherClasses,
                  Student: ROUTES.studentClasses,
                  Admin: ROUTES.adminOverview,
                };
                navigate(home[result.user.roleName] || ROUTES.landing, {
                  replace: true,
                });
              })
              .catch((reason) => onError(getApiErrorMessage(reason)));
          },
        });
        containerRef.current.replaceChildren();
        api.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          type: "standard",
          shape: "pill",
          text: mode === "register" ? "signup_with" : "signin_with",
          // The signed-in account chip is drawn about 10px off to the right inside Google's
          // frame, so leave room on both sides or its right edge is clipped.
          width: Math.max(200, Math.min(400, (containerRef.current.offsetWidth || 360) - 20)),
          locale: "vi",
        });
        setLoading(false);
      })
      .catch((reason) => {
        if (active) {
          setLoading(false);
          onError(getApiErrorMessage(reason));
        }
      });
    return () => {
      active = false;
    };
  }, [clientId, disabled, mode, navigate, onError, queryClient]);

  return { containerRef, loading, clientIdMissing: !clientId };
}
