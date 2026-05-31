'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import { forgotPasswordSchema } from '@/lib/validation/auth';
import { postJson } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';

type FormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotForm() {
  const [sent, setSent] = React.useState(false);
  const [devToken, setDevToken] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async (data) => {
    const res = await postJson<{ sent: boolean; devToken?: string }>('/api/auth/forgot-password', data);
    setDevToken(res.devToken ?? null);
    setSent(true);
  });

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-success/12 text-success">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="font-display text-xl font-bold">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          If an account exists, we've sent a reset link.
        </p>
        {devToken && (
          <div className="mt-4 rounded-lg border border-dashed bg-muted/50 p-3 text-left text-xs">
            <p className="font-medium text-foreground">Dev shortcut</p>
            <p className="mt-1 text-muted-foreground">
              Email is mocked. Use{' '}
              <Link href={`/reset-password?token=${devToken}`} className="font-medium text-primary underline">
                this reset link
              </Link>
              .
            </p>
          </div>
        )}
        <Button variant="ghost" className="mt-6" asChild>
          <Link href="/login">
            <ArrowLeft className="size-4" /> Back to login
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Reset your password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your email and we'll send a reset link.
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@brand.com" {...register('email')} />
        </Field>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Send reset link
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
