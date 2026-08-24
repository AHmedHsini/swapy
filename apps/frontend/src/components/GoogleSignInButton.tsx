import { useEffect, useRef, useState } from "react";

type AuthProviders = {
  googleEnabled: boolean;
  googleClientId: string | null;
  allowedHostedDomain: string | null;
};

type GoogleCredentialResponse = {
  credential: string;
  select_by?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            context?: string;
            ux_mode?: "popup" | "redirect";
            itp_support?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: string;
              theme?: string;
              size?: string;
              text?: string;
              shape?: string;
              logo_alignment?: string;
              width?: number;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:4000/api";

async function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return;
  const existing = document.querySelector<HTMLScriptElement>('script[data-google-gsi="true"]');
  if (existing) {
    await new Promise<void>((resolve, reject) => {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script")));
      if (window.google?.accounts?.id) resolve();
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services"));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  onCredential,
  onError,
  disabled,
}: {
  onCredential: (credential: string) => Promise<void> | void;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "disabled" | "error">("loading");
  const [hint, setHint] = useState("Loading Google Sign-In…");
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const errorRef = useRef(onError);
  errorRef.current = onError;

  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      try {
        const providers = await fetch(`${API_BASE_URL}/auth/providers`).then(async (res) => {
          if (!res.ok) throw new Error("Could not load auth providers");
          return res.json() as Promise<AuthProviders>;
        });

        if (cancelled) return;

        if (!providers.googleEnabled || !providers.googleClientId) {
          setStatus("disabled");
          setHint("Google Sign-In is not configured yet. Ask an admin to set GOOGLE_CLIENT_ID.");
          return;
        }

        await loadGoogleScript();
        if (cancelled || !hostRef.current || !window.google?.accounts?.id) return;

        hostRef.current.innerHTML = "";
        window.google.accounts.id.initialize({
          client_id: providers.googleClientId,
          callback: async (response) => {
            if (!response.credential) {
              errorRef.current("Google did not return a credential");
              return;
            }
            try {
              await callbackRef.current(response.credential);
            } catch (err) {
              errorRef.current(err instanceof Error ? err.message : "Google sign-in failed");
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          context: "signin",
          ux_mode: "popup",
          itp_support: true,
        });

        window.google.accounts.id.renderButton(hostRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          logo_alignment: "left",
          width: 340,
        });

        setStatus("ready");
        setHint(
          providers.allowedHostedDomain
            ? `Use your @${providers.allowedHostedDomain} Google account`
            : "Secure Google Sign-In · verified by Swapy servers"
        );
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setHint(err instanceof Error ? err.message : "Google Sign-In unavailable");
      }
    };

    void setup();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={`w-full ${disabled ? "pointer-events-none opacity-60" : ""}`}>
      <div ref={hostRef} className="flex justify-center min-h-[44px]" />
      <p className={`mt-2 text-center text-[11px] ${status === "error" ? "text-red-300" : "text-slate-500"}`}>
        {hint}
      </p>
    </div>
  );
}
