'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { resetPasswordSchema } from '@/lib/validation/auth';
import { postJson, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';

const formSchema = resetPasswordSchema.pick({ password: true });
type FormValues = z.infer<typeof formSchema>;

export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { password: '' } });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await postJson('/api/auth/reset-password', { token, password: data.password });
      toast.success('Password updated — please log in');
      router.push('/login');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not reset password');
    }
  });

  if (!token) {
    return (
      <div className="text-center">
        <h1 className="font-display text-xl font-bold">Invalid reset link</h1>
        <p className="mt-2 text-sm text-muted-foreground">This link is missing its token.</p>
        <Button className="mt-6" asChild>
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold">Set a new password</h1>
      <p className="mt-1 text-sm text-muted-foreground">Choose a strong password you'll remember.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <Field label="New password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters">
          <Input id="password" type="password" autoComplete="new-password" placeholder="••••••••" {...register('password')} />
        </Field>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Update password
        </Button>
      </form>
    </div>
  );
}
