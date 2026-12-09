"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LogOut, Mail } from "lucide-react";
import type { FormEvent } from "react";
import { AuthFrame } from "./auth-frame";
import { postPass } from "./client-api";
import type { Role } from "./model";

function useAccessSubmit() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(path: string, data: Record<string, unknown>, form?: HTMLFormElement) {
    setPending(true);
    setError("");
    try {
      await postPass(path, data);
      form?.reset();
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось выполнить действие.");
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error, clearError: () => setError("") };
}

function PasswordField({ label = "Пароль", fresh = false }: { label?: string; fresh?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="bm-auth-field">
      <label htmlFor="access-password">{label}</label>
      <div className="bm-password-field">
        <input id="access-password" name="password" type={show ? "text" : "password"} required
          placeholder={fresh ? "Не меньше 12 символов" : "Введите пароль"}
          autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 12 : undefined} maxLength={128} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Скрыть пароль" : "Показать пароль"}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}

export function OwnerAccess({ initialRegister = false, invitationRequired }: {
  initialRegister?: boolean; invitationRequired: boolean;
}) {
  const [isRegister, setIsRegister] = useState(initialRegister);
  const [passwordStep, setPasswordStep] = useState(false);
  const [email, setEmail] = useState("");
  const { submit, pending, error, clearError } = useAccessSubmit();

  function switchMode(register: boolean) {
    setIsRegister(register);
    setPasswordStep(false);
    clearError();
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordStep) {
      setEmail(email.trim().toLowerCase());
      setPasswordStep(true);
      return;
    }
    const form = event.currentTarget;
    const fields = new FormData(form);
    void submit("/api/pass/auth", {
      action: isRegister ? "register" : "owner", email, password: fields.get("password"),
      invitation: fields.get("invitation"),
    }, form);
  }

  return (
    <AuthFrame stage="owner">
      <div className="bm-auth-top">
        {passwordStep ? (
          <button type="button" className="bm-auth-back" disabled={pending} onClick={() => {
            setPasswordStep(false);
            clearError();
          }}><ArrowLeft /> Назад</button>
        ) : <span className="bm-auth-kicker">Кабинет владельца</span>}
        <span className="bm-auth-counter">{passwordStep ? "2" : "1"} из 2</span>
      </div>
      <h1>{passwordStep ? (isRegister ? "Придумайте пароль" : "Введите пароль") : (isRegister ? "Создайте аккаунт" : "Войти в BizModul")}</h1>
      <p className="bm-auth-lead">{passwordStep
        ? (isRegister ? "С этим паролем вы будете входить в кабинет." : "Продолжите вход в свой кабинет.")
        : (isRegister ? "Зарегистрируйтесь, чтобы создать свою компанию." : "Введите почту, которую указали при регистрации.")}</p>
      <form className="bm-auth-form" onSubmit={send} key={passwordStep ? "password" : "email"}>
        {passwordStep ? (
          <>
            <div className="bm-auth-email"><Mail /><span>{email}</span></div>
            <input type="hidden" name="username" value={email} autoComplete="username" />
            <PasswordField fresh={isRegister} />
            {isRegister && invitationRequired && <div className="bm-auth-field">
              <label htmlFor="signup-invitation">Код приглашения</label>
              <input id="signup-invitation" name="invitation" type="password" autoComplete="off" maxLength={256} required />
            </div>}
          </>
        ) : (
          <div className="bm-auth-field">
            <label htmlFor="owner-email">Электронная почта</label>
            <input id="owner-email" name="email" type="email" autoComplete="username" spellCheck={false} required
              maxLength={254} placeholder="name@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
        )}
        {error && <p className="bm-auth-error" role="alert">{error}</p>}
        <button type="submit" className="bm-auth-primary" disabled={pending}>
          {pending ? "Подождите…" : !passwordStep ? "Продолжить" : isRegister ? "Создать аккаунт" : "Войти"} <ArrowRight />
        </button>
      </form>
      <footer className="bm-auth-footer">
        <div>{isRegister ? "Уже есть аккаунт?" : "Впервые в BizModul?"}{" "}
          <button type="button" className="bm-auth-link" disabled={pending} onClick={() => switchMode(!isRegister)}>
            {isRegister ? "Войти" : "Создать аккаунт"}
          </button>
        </div>
        <Link className="bm-auth-link" href="/pass/scan">Отметка сотрудника <ArrowRight /></Link>
      </footer>
    </AuthFrame>
  );
}

export function CompanySetup({ email, canImport }: { email: string; canImport: boolean }) {
  const [importing, setImporting] = useState(false);
  const { submit, pending, error, clearError } = useAccessSubmit();

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void submit("/api/pass/companies", {
      ...Object.fromEntries(new FormData(form)), action: importing ? "claim" : "create",
    }, form);
  }

  return (
    <AuthFrame stage="company">
      <div className="bm-auth-top"><span className="bm-auth-kicker">Рабочее пространство</span><SignOutButton role="owner" /></div>
      <h1>{importing ? "Перенос компании" : "Создайте компанию"}</h1>
      <p className="bm-auth-lead">{importing ? "Подтвердите пароль прежнего кабинета." : "Укажите название, которое увидят ваши сотрудники."}</p>
      <div className="bm-auth-email"><Mail /><span>{email}</span></div>
      <form className="bm-auth-form" onSubmit={create} key={importing ? "import" : "company"}>
        {importing ? <PasswordField label="Прежний пароль владельца" /> : <div className="bm-auth-field">
          <label htmlFor="company-name">Название компании</label>
          <input id="company-name" name="name" autoComplete="organization" required minLength={2} maxLength={100}
            placeholder="Например, Север Студио" />
        </div>}
        {error && <p className="bm-auth-error" role="alert">{error}</p>}
        <button type="submit" className="bm-auth-primary" disabled={pending}>
          {pending ? "Подождите…" : importing ? "Перенести компанию" : "Создать компанию"} <ArrowRight />
        </button>
      </form>
      {canImport && <footer className="bm-auth-footer">
        <button type="button" disabled={pending} className="bm-auth-link" onClick={() => {
          setImporting(!importing);
          clearError();
        }}>{importing ? "Создать новую компанию" : "Перенести прежнюю компанию"}</button>
      </footer>}
    </AuthFrame>
  );
}

export function EmployeeAccess({ company, companyId }: { company?: string; companyId: string | null }) {
  const { submit, pending, error } = useAccessSubmit();
  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void submit("/api/pass/auth", { action: "employee", code: new FormData(form).get("code"), companyId }, form);
  }
  return (
    <AuthFrame stage="employee">
      <span className="bm-auth-kicker">{company ?? "QR-проходная"}</span>
      <h1>Вход сотрудника</h1>
      <p className="bm-auth-lead">Введите персональный код, который выдал владелец компании.</p>
      <form className="bm-auth-form" onSubmit={login}>
        <div className="bm-auth-field"><label htmlFor="employee-code">Персональный код</label>
          <input id="employee-code" name="code" type="password" autoComplete="current-password" required maxLength={64}
            placeholder="Вставьте или введите код" />
        </div>
        {error && <p className="bm-auth-error" role="alert">{error}</p>}
        <button type="submit" className="bm-auth-primary" disabled={pending}>{pending ? "Подождите…" : "Войти"} <ArrowRight /></button>
      </form>
      <footer className="bm-auth-footer"><Link className="bm-auth-link" href="/pass">Кабинет владельца <ArrowRight /></Link></footer>
    </AuthFrame>
  );
}

export function SignOutButton({ role }: { role: Role }) {
  const { submit, pending, error } = useAccessSubmit();
  return (
    <div className="pass-sign-out">
      <button type="button" className="glass-button" onClick={() => submit("/api/pass/auth", { action: "logout", role })} disabled={pending}>
        <LogOut /> Выйти
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
