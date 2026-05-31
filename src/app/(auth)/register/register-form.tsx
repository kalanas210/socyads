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
      toast.success('Account created — welcome to CreatorHub!');
      router.push(role === 'SELLER' ? '/sell/apply' : '/dashboard');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not create your account');
    }
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Join free and get welcome points to start.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {(
          [
            { value: 'BUYER', icon: ShoppingBag, title: "I'm a brand", desc: 'Hire creators' },
            { value: 'SELLER', icon: Megaphone, title: "I'm a creator", desc: 'Sell my reach' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setRole(opt.value)}
            className={cn(
              'rounded-xl border p-3 text-left transition',
              role === opt.value
                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                : 'hover:border-primary/40',
            )}
          >
            <opt.icon className={cn('mb-1.5 size-5', role === opt.value ? 'text-primary' : 'text-muted-foreground')} />
            <p className="text-sm font-semibold">{opt.title}</p>
            <p className="text-xs text-muted-foreground">{opt.desc}</p>
          </button>
        ))}
      </div>

      <div className="mt-5">
        <GoogleButton role={role} next={role === 'SELLER' ? '/sell/apply' : '/dashboard'} label="Sign up with Google" />
      </div>
      <div className="my-5 flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
