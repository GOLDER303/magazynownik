import { useState, type FormEvent } from "react";
import logoUrl from "../assets/logo.svg";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { TextField } from "../ui/TextField";
import { ROLE_LABELS } from "./roles";

type LoginFieldErrors = {
  login?: string;
  password?: string;
};

export function LoginPage() {
  const [loginValue, setLoginValue] = useState("");
  const [passwordValue, setPasswordValue] = useState("");
  const [isRemembered, setIsRemembered] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  // Validates the form before any request is sent.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextFieldErrors: LoginFieldErrors = {
      login: loginValue.trim() ? undefined : "Podaj login",
      password: passwordValue ? undefined : "Podaj hasło",
    };
    setFieldErrors(nextFieldErrors);
  }

  return (
    <div className="flex min-h-screen justify-center bg-[#171e29]">
      <main className="flex w-full max-w-[700px] flex-col items-center bg-white px-6 pt-[18vh] pb-8">
        <div className="flex w-full max-w-[372px] flex-1 flex-col">
          <div className="flex flex-col items-center text-center">
            <img src={logoUrl} alt="Magazynownik" className="size-12" />
            <p className="mt-4 text-xl font-semibold tracking-tight text-ink">Magazynownik</p>
            <p className="mt-1 text-[10.5px] tracking-[0.09em] text-subtle">SYSTEM ZARZĄDZANIA MAGAZYNEM</p>
            <h1 className="mt-10 text-2xl font-semibold tracking-tight text-ink">Logowanie</h1>
            <p className="mt-3 text-sm text-muted">Podaj dane dostępowe otrzymane od administratora.</p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
            <TextField
              label="Login"
              name="login"
              autoComplete="username"
              value={loginValue}
              onChange={(event) => setLoginValue(event.target.value)}
              error={fieldErrors.login}
            />
            <TextField
              label="Hasło"
              name="password"
              type="password"
              autoComplete="current-password"
              value={passwordValue}
              onChange={(event) => setPasswordValue(event.target.value)}
              error={fieldErrors.password}
            />
            <Checkbox
              label="Zapamiętaj mnie"
              checked={isRemembered}
              onChange={(event) => setIsRemembered(event.target.checked)}
            />
            <Button type="submit" className="mt-2 h-10 w-full">
              Zaloguj się
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-6 text-center text-xs leading-5 text-subtle">
            <p>Rola użytkownika rozpoznawana jest automatycznie po zalogowaniu:</p>
            <p className="font-bold text-[#5b6775]">{Object.values(ROLE_LABELS).join(" · ")}</p>
          </div>
        </div>
        <p className="text-[11px] text-[#9aa5b1]">Bazy danych 2 — projekt · PostgreSQL · Spring Boot · React</p>
      </main>
    </div>
  );
}
