import type { Metadata } from 'next';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { listOrdersForUser } from '@/lib/services/order-service';
import { OrderList } from '@/components/order/order-list';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Role } from '@prisma/client';

export const metadata: Metadata = { title: 'Orders' };
export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const user = (await getCurrentUser())!;
  const buying = await listOrdersForUser(user.id, user.role, 'buyer');
  const selling = user.role !== Role.BUYER ? await listOrdersForUser(user.id, user.role, 'seller') : [];

  const buyerEmpty = (
    <EmptyState
      icon={ShoppingBag}
      title="No orders yet"
      description="When you order a gig, it'll show up here."
      action={
        <Button asChild>
          <Link href="/explore">Explore gigs</Link>
        </Button>
      }
    />
  );

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Orders</h1>

      {user.role === Role.BUYER ? (
        buying.length ? (
          <OrderList orders={buying} perspective="buyer" />
        ) : (
          buyerEmpty
        )
      ) : (
        <Tabs defaultValue="buying">
          <TabsList>
            <TabsTrigger value="buying">Buying ({buying.length})</TabsTrigger>
            <TabsTrigger value="selling">Selling ({selling.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="buying">
            {buying.length ? <OrderList orders={buying} perspective="buyer" /> : buyerEmpty}
          </TabsContent>
          <TabsContent value="selling">
            {selling.length ? (
              <OrderList orders={selling} perspective="seller" />
            ) : (
              <EmptyState
                icon={ShoppingBag}
                title="No sales yet"
                description="Publish a gig to start receiving orders."
                action={
                  <Button asChild>
                    <Link href="/sell/gigs/new">Create a gig</Link>
                  </Button>
                }
              />
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
