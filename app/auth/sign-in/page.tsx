import { AuthForm } from "@/components/auth-form";
import { DemoLogin } from "@/components/demo-login";
import { DEMO_ACCOUNTS, DEMO_GUEST } from "@/lib/demo-account";

export default function SignInPage() {
  return (
    <AuthForm mode="sign-in">
      <DemoLogin accounts={DEMO_ACCOUNTS.map(({ name, description }) => ({ name, description }))} guest={DEMO_GUEST} />
    </AuthForm>
  );
}
