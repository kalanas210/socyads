'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { loginSchema, type LoginInput } from '@/lib/validation/auth';
import { postJson, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { GoogleButton } from '@/components/auth/google-button';

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') ?? '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await postJson('/api/auth/login', data);
      toast.success('Welcome back!');
      router.push(next);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not sign you in');
    }
  });

  return (
    <div>
      <span className="inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary">
        <span className="h-px w-6 bg-primary/60" aria-hidden />
        Sign in
      </span>
      <h1 className="mt-4 text-balance font-display text-3xl font-medium leading-[1.08] tracking-tight">
        Welcome <span className="italic text-primary">back</span>.
      </h1>
      <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
        Log in to manage your campaigns and orders.
      </p>

      <div className="mt-8">
        <GoogleButton next={next} />
      </div>
      <div className="my-6 flex items-center gap-4">
        <Separator className="flex-1 bg-border/70" />
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">or</span>
        <Separator className="flex-1 bg-border/70" />
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@brand.com" {...register('email')} />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
        >
          <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••" {...register('password')} />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Log in
        </Button>
      </form>

      <p className="mt-8 border-t border-border/70 pt-6 text-sm text-muted-foreground">
        New to CreatorHub?{' '}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
