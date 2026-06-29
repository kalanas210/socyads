import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { getVerificationData } from '@/lib/services/seller-service';
import { SellerApplicationForm } from './application-form';
import { strArray } from '@/lib/json';

export const metadata: Metadata = { title: 'Seller application' };
export const dynamic = 'force-dynamic';

export default async function ApplyPage() {
  const user = (await getCurrentUser())!;
  const profile = await getVerificationData(user.id);
  if (profile?.applicationStatus === 'APPROVED') redirect('/sell/gigs');

  return (
    <SellerApplicationForm
      initial={
        profile
          ? {
              professionalTitle: profile.professionalTitle,
              bio: profile.bio,
              location: profile.location ?? '',
              skills: strArray(profile.skills),
              categories: strArray(profile.categories),
              socials: profile.socialAccounts.map((a) => ({
                platform: a.platform,
                handle: a.handle,
                profileUrl: a.profileUrl,
                claimedFollowers: a.claimedFollowers,
              })),
            }
          : undefined
      }
    />
  );
}
