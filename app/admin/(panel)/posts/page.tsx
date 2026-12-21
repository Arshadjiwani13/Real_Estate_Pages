import { adminListProperties, getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { buildPosts } from "@/lib/posts";
import { CHANNELS, trackedLink } from "@/lib/channels";
import { PostKit } from "@/components/admin/PostKit";

export default async function PostsPage() {
  const [props, s] = await Promise.all([adminListProperties(), getSettings()]);
  const items = props
    .filter((p) => p.status === "available" || p.status === "under_negotiation")
    .map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      hidden: !p.is_published,
      posts: buildPosts(p, SITE_URL, s.brand_name),
      links: CHANNELS.map((c) => ({ key: c.key, label: c.label, url: trackedLink(SITE_URL, p.slug, c.key) })),
    }));
  return (
    <div>
      <h1 className="font-display text-3xl">Post kit</h1>
      <p className="mb-6 max-w-3xl text-sm text-slate">
        Ready-made posts for each channel, written from the listing&apos;s own details. Check and edit the text, copy it, and post it from your own account.
        Each channel&apos;s link carries its own tag, so Enquiries shows where each enquiry came from. Posting is done by you: the portals and Facebook groups
        do not allow automatic posting, and accounts that post automatically are usually blocked.
      </p>
      <PostKit items={items} />
    </div>
  );
}
