import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { MockRoom } from './mock-room';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meeting room' };

export default async function MeetingRoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const user = (await getCurrentUser())!;
  const meeting = await db.meeting.findFirst({
    where: { roomId },
    include: {
      buyer: { select: { id: true, name: true } },
      seller: { select: { id: true, name: true } },
    },
  });
  if (!meeting || (meeting.buyerId !== user.id && meeting.sellerId !== user.id)) notFound();

  const other = meeting.buyerId === user.id ? meeting.seller : meeting.buyer;

  return (
    <MockRoom
      meetingId={meeting.id}
      myName={user.name}
      otherName={other.name}
      isVerification={meeting.purpose === 'VERIFICATION'}
    />
  );
}
