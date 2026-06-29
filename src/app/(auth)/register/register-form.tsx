'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ShoppingBag, Megaphone } from 'lucide-react';
import { registerSchema, type RegisterInput } from '@/lib/validation/auth';
import { postJson, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { GoogleButton } from '@/components/auth/google-button';
import { cn } from '@/lib/utils';

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get('role') === 'SELLER' ? 'SELLER' : 'BUYER';
  const refCode = params.get('ref') ?? undefined;

  const [role, setRole] = React.useState<'BUYER' | 'SELLER'>(initialRole);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', role: initialRole, referralCode: refCode },
  });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await postJson('/api/auth/register', { ...data, role });
      toast.success('Account created. Welcome to CreatorHub!');
      router.push(role === 'SELLER' ? '/sell/apply' : '/dashboard');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not create your account');
    }
  });

  return (
    <div>
      <span className="inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary">
        <span className="h-px w-6 bg-primary/60" aria-hidden />
        Join free
      </span>
      <h1 className="mt-4 text-balance font-display text-3xl font-medium leading-[1.08] tracking-tight">
        Create your <span className="italic text-primary">account</span>.
      </h1>
      <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
        Sign up in under a minute and get welcome points to start.
      </p>

      <fieldset className="mt-7">
        <legend className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          I am joining as
        </legend>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
          {(
            [
              { value: 'BUYER', icon: ShoppingBag, title: "I'm a brand", desc: 'Hire creators' },
              { value: 'SELLER', icon: Megaphone, title: "I'm a creator", desc: 'Sell my reach' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={role === opt.value}
              onClick={() => setRole(opt.value)}
              className={cn(
                'p-4 text-left transition-colors',
                role === opt.value
                  ? 'bg-primary/10 text-foreground'
                  : 'bg-background text-muted-foreground hover:bg-secondary/60',
              )}
            >
              <opt.icon
                className={cn('mb-2 size-5', role === opt.value ? 'text-primary' : 'text-muted-foreground')}
              />
              <p className="font-display text-base font-medium tracking-tight text-foreground">{opt.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{opt.desc}</p>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <GoogleButton role={role} next={role === 'SELLER' ? '/sell/apply' : '/dashboard'} label="Sign up with Google" />
      </div>
      <div className="my-6 flex items-center gap-4">
        <Separator className="flex-1 bg-border/70" />
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">or</span>
        <Separator className="flex-1 bg-border/70" />
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" placeholder="Jane Doe" {...register('name')} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@brand.com" {...register('email')} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters">
          <Input id="password" type="password" autoComplete="new-password" placeholder="••••••••" {...register('password')} />
        </Field>
        <Field label="Referral code (optional)" htmlFor="referralCode" error={errors.referralCode?.message}>
          <Input id="referralCode" placeholder="e.g. K7M2QPA5" {...register('referralCode')} />
        </Field>
        <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Create account
        </Button>
      </form>

      <p className="mt-8 border-t border-border/70 pt-6 text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
